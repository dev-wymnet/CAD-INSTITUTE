/**
 * Security and behaviour tests for supabase/setup.sql: what the public website
 * and each staff role can read and change, plus the automatic rules (student
 * and receipt numbers, fees and balances, stock, certificates, spam limits).
 *
 *   TEST_DATABASE_URL=postgres://postgres:password@localhost:5432/postgres pnpm db:test
 *
 * Needs a LOCAL Postgres you can create databases on (never the Supabase
 * project). Creates a throwaway database "cad_policy_test", applies
 * supabase/tests/stub.sql (Supabase's roles, auth.uid(), storage) and
 * supabase/setup.sql, runs every check as the API would (a transaction with the
 * request's role and JWT claims), then drops the database again.
 */
import { readFileSync } from "node:fs";
import pg from "pg";

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  console.error("Set TEST_DATABASE_URL to a local Postgres you can create databases on, e.g.\n  postgres://postgres:password@localhost:5432/postgres");
  process.exit(1);
}
if (/supabase\.(co|com|net)|pooler/.test(url)) {
  console.error("TEST_DATABASE_URL must be a local Postgres: these tests create and drop databases.");
  process.exit(1);
}

const TEST_DB = "cad_policy_test";
const setupSql = readFileSync(new URL("../supabase/setup.sql", import.meta.url), "utf8");
const stubSql = readFileSync(new URL("../supabase/tests/stub.sql", import.meta.url), "utf8");

const server = new pg.Client({ connectionString: url });
await server.connect();
await server.query(`drop database if exists ${TEST_DB} with (force)`);
await server.query(`create database ${TEST_DB}`);
const testUrl = new URL(url);
testUrl.pathname = `/${TEST_DB}`;

const db = new pg.Client({ connectionString: testUrl.toString() });
await db.connect();
db.on("notice", () => {});
await db.query(stubSql);
await db.query(setupSql);
console.log("setup.sql applied to a fresh test database\n");

let passed = 0;
const failures = [];
function check(name, cond, detail = "") {
  if (cond) passed++;
  else failures.push(`${name}${detail ? `  [${detail}]` : ""}`);
  console.log(`${cond ? "ok  " : "FAIL"}  ${name}${!cond && detail ? `  [${detail}]` : ""}`);
}

/** Runs fn as an API request would: one transaction with the role and JWT claims set. */
async function as(who, fn) {
  await db.query("begin");
  try {
    await db.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: who.role, sub: who.sub })]);
    await db.query(`set local role ${who.role}`);
    const r = await fn((sql, params) => db.query(sql, params));
    await db.query("commit");
    return { ok: true, r };
  } catch (error) {
    await db.query("rollback");
    return { ok: false, error };
  }
}
const one = async (sql, params) => (await db.query(sql, params)).rows[0];
const errText = (res) => (res.ok ? "no error" : `${res.error.code} ${res.error.message}`);

// ---------------------------------------------------------------- people
const ids = {};
for (const n of ["admin", "editor", "admissions", "hub", "stranger", "former"]) {
  ids[n] = (await one("insert into auth.users (email) values ($1) returning id", [`${n}@test.local`])).id;
}
await db.query(
  `insert into profiles (id, email, full_name, role) values
   ($1, 'admin@test.local', 'Ada Admin', 'admin'), ($2, 'editor@test.local', 'Eddie Editor', 'editor'),
   ($3, 'admissions@test.local', 'Amaka Admissions', 'admissions'), ($4, 'hub@test.local', 'Hassan Hub', 'hub'),
   ($5, 'former@test.local', 'Femi Former', 'editor')`,
  [ids.admin, ids.editor, ids.admissions, ids.hub, ids.former],
);
await db.query("update profiles set active = false where id = $1", [ids.former]);

const anon = { role: "anon" };
const user = (n) => ({ role: "authenticated", sub: ids[n] });
const [A, E, M, H, S, F] = ["admin", "editor", "admissions", "hub", "stranger", "former"].map(user);
const today = (await one("select public.today() as d")).d;

// ---------------------------------------------------------------- public website (anon)
let r = await as(anon, (q) => q("select count(*)::int n from programmes"));
check("anon reads published programmes", r.ok && r.r.rows[0].n === 3, errText(r));
r = await as(anon, (q) => q("select count(*)::int n from faqs"));
check("anon reads FAQs", r.ok && r.r.rows[0].n === 22, errText(r));
for (const t of ["learners", "enquiries", "payments", "activity", "profiles", "office_settings", "enrolment_summary", "tasks", "role_access"]) {
  r = await as(anon, (q) => q(`select * from ${t} limit 1`));
  check(`anon cannot read ${t}`, !r.ok && r.error.code === "42501", errText(r));
}
r = await as(anon, (q) => q("insert into programmes (slug, title, short_title, summary) values ('x', 'x', 'x', 'x')"));
check("anon cannot add programmes", !r.ok && r.error.code === "42501", errText(r));
r = await as(anon, (q) =>
  q("insert into enquiries (type, full_name, phone, consent, status, assigned_to) values ('bootcamp', 'Tolu Visitor', '0803 000 0001', true, 'enrolled', $1)", [ids.admin]),
);
check("anon submits an enquiry", r.ok, errText(r));
const spoof = await one("select status, assigned_to from enquiries where full_name = 'Tolu Visitor'");
check("public enquiry forced to new and unassigned", spoof?.status === "new" && spoof.assigned_to === null, JSON.stringify(spoof));
r = await as(anon, (q) => q("insert into enquiries (type, full_name, phone, consent) values ('general', 'No Consent', '0803 000 0002', false)"));
check("enquiry without consent refused", !r.ok && r.error.code === "42501", errText(r));
r = await as(anon, (q) => q("insert into enquiries (type, full_name, phone, consent, details) values ('general', 'Big Payload', '0803 000 0009', true, $1)", [JSON.stringify({ x: "a".repeat(7000) })]));
check("oversized enquiry details refused", !r.ok && r.error.code === "23514", errText(r));
let blocked = null;
for (let i = 0; i < 6; i++) {
  r = await as(anon, (q) => q("insert into enquiries (type, full_name, phone, consent) values ('general', 'Spam Bot', $1, true)", [i % 2 ? "+234 803 000 0003" : "08030000003"]));
  if (!r.ok) { blocked = { i, r }; break; }
}
check("6th enquiry from one phone (typed 0803… or +234 803…) is blocked", blocked?.i === 5 && blocked.r.error.message === "too_many_enquiries", blocked ? errText(blocked.r) : "never blocked");
let blocked2 = null;
for (let i = 0; i < 6; i++) {
  r = await as(anon, (q) => q("insert into enquiries (type, full_name, phone, consent) values ('general', 'Spam Bot 2', '0803 000 0004', true)"));
  if (!r.ok) { blocked2 = { i, r }; break; }
}
check("6th identical-phone enquiry is blocked", blocked2?.i === 5 && blocked2.r.error.message === "too_many_enquiries", blocked2 ? errText(blocked2.r) : "never blocked");
r = await as(anon, (q) => q("insert into newsletter_subscribers (email, source) values ('Reader@Example.com', 'footer')"));
check("anon subscribes", r.ok, errText(r));
r = await as(anon, (q) => q("insert into newsletter_subscribers (email, source) values ('reader@example.com', 'footer')"));
check("duplicate subscription (any case) rejected as 23505", !r.ok && r.error.code === "23505", errText(r));
await db.query("update bootcamps set published = false where slug = (select slug from bootcamps order by sort limit 1)");
r = await as(anon, (q) => q("select count(*)::int n from bootcamps"));
check("anon doesn't see unpublished bootcamps", r.ok && r.r.rows[0].n === 32, errText(r));
r = await as(anon, (q) => q("select public.has_access('courses') a, public.is_staff() s"));
check("anon has no staff access", r.ok && r.r.rows[0].a === false && r.r.rows[0].s === false, errText(r));
r = await as(anon, (q) => q("select public.certificate_code()"));
check("anon cannot call internal functions", !r.ok && r.error.code === "42501", errText(r));
r = await as(anon, (q) => q("select * from verify_certificate('CAD-AAAA-BBBB')"));
check("verify unknown certificate: no rows", r.ok && r.r.rowCount === 0, errText(r));

// ---------------------------------------------------------------- editor
r = await as(E, (q) => q("update programmes set title = title || ' ' where slug = 'robotics-embedded-systems' returning slug"));
check("editor edits a programme", r.ok && r.r.rowCount === 1, errText(r));
r = await as(E, (q) => q("update programmes set accreditation_status = 'approved' where slug = 'robotics-embedded-systems'"));
check("editor cannot change accreditation", !r.ok && r.error.code === "42501", errText(r));
r = await as(E, (q) => q("insert into programmes (slug, title, short_title, summary, accreditation_status) values ('drones', 'Drones', 'Drones', 'x', 'proposed')"));
check("editor cannot create a programme with accreditation wording", !r.ok && r.error.code === "42501", errText(r));
r = await as(E, (q) => q("update programmes set accreditation_wording = 'Accredited' where slug = 'nd-computer-science'"));
check("editor cannot change the ND accreditation wording", !r.ok && r.error.code === "42501", errText(r));
r = await as(E, (q) => q("update programmes set fees = 'To be confirmed', delivery_format = 'On campus' where slug = 'nd-computer-science' returning slug"));
check("editor fills in programme facts", r.ok && r.r.rowCount === 1, errText(r));
r = await as(E, (q) => q("insert into bootcamps (slug, category, title, summary) values ('drone-basics', 'robotics-electronics', 'Drone Basics', 'Fly safely') returning slug"));
check("editor adds a bootcamp", r.ok, errText(r));
let act = await one("select actor_name, action from activity where entity = 'bootcamps' and entity_id = 'drone-basics' order by id desc limit 1");
check("activity logs the editor's create", act?.actor_name === "Eddie Editor" && act.action === "create", JSON.stringify(act));
r = await as(E, (q) => q("update bootcamps set fee_naira = 50000 where slug = 'drone-basics'"));
act = await one("select changes from activity where entity = 'bootcamps' and entity_id = 'drone-basics' and action = 'update' order by id desc limit 1");
check("activity records the field change", JSON.stringify(act?.changes) === JSON.stringify({ fee_naira: [null, 50000] }), JSON.stringify(act));
r = await as(E, (q) => q("update bootcamps set fee_naira = 50000 where slug = 'drone-basics'"));
const updates = await one("select count(*)::int n from activity where entity = 'bootcamps' and entity_id = 'drone-basics' and action = 'update'");
check("saving without changes logs nothing", updates.n === 1, JSON.stringify(updates));
r = await as(E, (q) => q("select count(*)::int n from bootcamps"));
check("editor sees unpublished bootcamps too", r.ok && r.r.rows[0].n === 34, errText(r));
r = await as(E, (q) => q("select count(*)::int n from enquiries"));
check("editor sees no enquiries", r.ok && r.r.rows[0].n === 0, errText(r));
r = await as(E, (q) => q("insert into learners (full_name) values ('Not Allowed')"));
check("editor cannot add learners", !r.ok && r.error.code === "42501", errText(r));
r = await as(E, (q) => q("insert into hub_services (title) values ('Nope')"));
check("editor cannot add hub services", !r.ok && r.error.code === "42501", errText(r));
r = await as(E, (q) => q("update profiles set role = 'admin', full_name = 'Eddie E. Editor' where id = $1", [ids.editor]));
const ed = await one("select role, full_name from profiles where id = $1", [ids.editor]);
check("editor renames self but can't promote self", r.ok && ed.role === "editor" && ed.full_name === "Eddie E. Editor", JSON.stringify(ed));
r = await as(E, (q) => q("update profiles set full_name = 'Hacked' where id = $1", [ids.hub]));
check("editor cannot edit a colleague's profile", r.ok && r.r.rowCount === 0, errText(r));
r = await as(E, (q) => q("select count(*)::int n from profiles"));
check("staff can see colleagues (for assigning)", r.ok && r.r.rows[0].n === 5, errText(r));
r = await as(E, (q) => q("insert into cohorts (name, bootcamp, start_date, capacity) values ('January 2027', 'drone-basics', '2027-01-10', 12) returning id"));
check("editor adds a cohort", r.ok, errText(r));
const cohortId = r.ok ? r.r.rows[0].id : null;
r = await as(E, (q) => q("insert into cohorts (name, bootcamp, programme) values ('Both', 'drone-basics', 'robotics-embedded-systems')"));
check("a cohort belongs to exactly one course", !r.ok && r.error.code === "23514", errText(r));
r = await as(E, (q) => q("insert into cohorts (name, bootcamp, start_date, end_date) values ('Backwards', 'drone-basics', '2027-02-01', '2027-01-01')"));
check("cohort end date can't be before start", !r.ok && r.error.code === "23514", errText(r));
r = await as(E, (q) => q("insert into posts (slug, title, published) values ('open-day', 'Open Day', true) returning published_on"));
check("publishing a post stamps today's date", r.ok && String(r.r.rows[0].published_on) === String(today), errText(r));
r = await as(E, (q) => q("insert into posts (slug, title) values ('draft-post', 'Draft') returning published_on"));
check("drafts have no date yet", r.ok && r.r.rows[0].published_on === null, errText(r));
r = await as(E, (q) => q("insert into role_access (role, area, level) values ('editor', 'fees', 'edit')"));
check("editor cannot grant themselves access", !r.ok && r.error.code === "42501", errText(r));
r = await as(E, (q) => q("update site_settings set phone = '1' where id = 1"));
check("editor cannot change contact details (no site access)", r.ok && r.r.rowCount === 0, errText(r));
r = await as(E, (q) => q("select count(*)::int n from activity where area = 'enquiries'"));
check("editor can't see enquiry history", r.ok && r.r.rows[0].n === 0, errText(r));
r = await as(E, (q) => q("insert into storage.objects (bucket_id, name) values ('evidence', 'x.pdf')"));
check("editor cannot upload accreditation evidence", !r.ok && r.error.code === "42501", errText(r));
r = await as(E, (q) => q("insert into storage.objects (bucket_id, name) values ('media', 'library/a.jpg')"));
check("editor uploads media", r.ok, errText(r));

// ---------------------------------------------------------------- admissions
r = await as(M, (q) => q("select count(*)::int n from enquiries"));
check("admissions sees all enquiries", r.ok && r.r.rows[0].n >= 7, errText(r));
const enquiryId = (await one("select id from enquiries where full_name = 'Tolu Visitor'")).id;
r = await as(M, (q) => q("update enquiries set status = 'contacted', assigned_to = $2, follow_up_on = $3 where id = $1", [enquiryId, ids.admissions, today]));
check("admissions assigns and follows up", r.ok && r.r.rowCount === 1, errText(r));
r = await as(M, (q) => q("insert into activity (area, entity, entity_id, action, note) values ('enquiries', 'enquiries', $1, 'note', 'Called, visiting Monday') returning actor_name, actor_id", [enquiryId]));
check("admissions adds a note (author filled in)", r.ok && r.r.rows[0].actor_name === "Amaka Admissions" && r.r.rows[0].actor_id === ids.admissions, errText(r));
r = await as(M, (q) => q("insert into activity (area, entity, entity_id, action, note, actor_name) values ('enquiries', 'enquiries', $1, 'update', 'fake', 'Ada Admin')", [enquiryId]));
check("staff cannot forge history entries", !r.ok && r.error.code === "42501", errText(r));
r = await as(H, (q) => q("insert into activity (area, entity, entity_id, action, note) values ('enquiries', 'enquiries', $1, 'note', 'hi')", [enquiryId]));
check("hub cannot note on enquiries", !r.ok && r.error.code === "42501", errText(r));
r = await as(M, (q) => q("insert into learners (full_name, phone, enquiry_id) values ('Tolu Visitor', '0803 000 0001', $1) returning id, student_no", [enquiryId]));
check("admissions adds a learner with a student number", r.ok && /^CAD-\d{4}-0001$/.test(r.r.rows[0].student_no), errText(r) + (r.ok ? r.r.rows[0].student_no : ""));
const learnerId = r.ok ? r.r.rows[0].id : null;
r = await as(M, (q) => q("insert into enrolments (learner_id, cohort_id) values ($1, $2) returning id, fee_naira, status", [learnerId, cohortId]));
check("enrolment takes the bootcamp's fee", r.ok && r.r.rows[0].fee_naira === 50000 && r.r.rows[0].status === "pending", errText(r));
const enrolmentId = r.ok ? r.r.rows[0].id : null;
check("enrolling marks the enquiry won", (await one("select status from enquiries where id = $1", [enquiryId])).status === "enrolled");
act = await one("select entity_label from activity where entity = 'enrolments' order by id desc limit 1");
check("enrolment history is labelled learner · course", act?.entity_label === "Tolu Visitor · Drone Basics", JSON.stringify(act));
r = await as(M, (q) => q("insert into enrolments (learner_id, cohort_id) values ($1, $2)", [learnerId, cohortId]));
check("no double enrolment on one cohort", !r.ok && r.error.code === "23505", errText(r));
r = await as(M, (q) => q("insert into payments (enrolment_id, amount_naira, method) values ($1, 20000, 'transfer') returning receipt_no, recorded_by", [enrolmentId]));
check("payment gets a receipt number and recorder", r.ok && /^R-\d{4}-00001$/.test(r.r.rows[0].receipt_no) && r.r.rows[0].recorded_by === ids.admissions, errText(r));
const paymentRow = r.ok ? r.r.rows[0] : null;
r = await as(M, (q) => q("insert into payments (enrolment_id, amount_naira) values ($1, 0)", [enrolmentId]));
check("zero payments refused", !r.ok && r.error.code === "23514", errText(r));
r = await as(M, (q) => q("select paid_naira::int p, balance_naira::int b, learner_name, course_title from enrolment_summary where id = $1", [enrolmentId]));
check("enrolment summary: paid and balance", r.ok && r.r.rows[0].p === 20000 && r.r.rows[0].b === 30000 && r.r.rows[0].course_title === "Drone Basics", errText(r) + JSON.stringify(r.r?.rows?.[0]));
r = await as(M, (q) => q("select learner_name, recorded_by_name from payment_summary where receipt_no = $1", [paymentRow?.receipt_no]));
check("payment summary names learner and recorder", r.ok && r.r.rows[0]?.learner_name === "Tolu Visitor" && r.r.rows[0]?.recorded_by_name === "Amaka Admissions", errText(r));
r = await as(M, (q) => q("select balance_naira::int b, enrolments, courses from learner_summary where id = $1", [learnerId]));
check("learner summary: balance and courses", r.ok && r.r.rows[0].b === 30000 && r.r.rows[0].enrolments === 1 && r.r.rows[0].courses === "Drone Basics", errText(r));
r = await as(M, (q) => q("insert into certificates (enrolment_id) values ($1)", [enrolmentId]));
check("no certificate before completion", !r.ok && /completed/.test(r.error.message), errText(r));
r = await as(M, (q) => q("update enrolments set status = 'completed' where id = $1 returning completed_on", [enrolmentId]));
check("completing stamps the date", r.ok && String(r.r.rows[0].completed_on) === String(today), errText(r));
r = await as(M, (q) => q("insert into certificates (enrolment_id) values ($1) returning code, learner_name, course_title, cohort_name", [enrolmentId]));
const cert = r.ok ? r.r.rows[0] : null;
check("certificate issued with a random code and snapshot names",
  r.ok && /^CAD-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(cert.code) && cert.learner_name === "Tolu Visitor" && cert.course_title === "Drone Basics" && cert.cohort_name === "January 2027",
  errText(r) + JSON.stringify(cert));
r = await as(anon, (q) => q("select * from verify_certificate($1)", [cert?.code?.toLowerCase()]));
check("public verification finds it (any case)", r.ok && r.r.rows[0]?.learner_name === "Tolu Visitor" && r.r.rows[0].status === "valid", errText(r));
r = await as(M, (q) => q("update certificates set learner_name = '' where code = $1 returning learner_name", [cert?.code]));
check("clearing the printed name refills it from the learner", r.ok && r.r.rows[0]?.learner_name === "Tolu Visitor", errText(r));
r = await as(M, (q) => q("select learner_id, student_no from certificate_summary where code = $1", [cert?.code]));
check("certificate summary links the learner", r.ok && r.r.rows[0]?.learner_id === learnerId, errText(r));
r = await as(M, (q) => q("select seats_taken, enrolled from cohort_summary where id = $1", [cohortId]));
check("cohort summary counts seats", r.ok && r.r.rows[0].seats_taken === 1 && r.r.rows[0].enrolled === 1, errText(r));
r = await as(anon, (q) => q("select name, public.seats_taken(c) as taken from cohorts c where id = $1", [cohortId]));
check("public site reads seats taken without seeing enrolments", r.ok && r.r.rows[0].taken === 1, errText(r));
r = await as(M, (q) => q("delete from payments where enrolment_id = $1", [enrolmentId]));
check("admissions cannot delete payments", r.ok && r.r.rowCount === 0, errText(r));
r = await as(M, (q) => q("delete from learners where id = $1", [learnerId]));
check("a learner with payments/certificates can't be deleted", !r.ok && r.error.code === "23503", errText(r));
r = await as(M, (q) => q("select count(*)::int n from sales"));
check("admissions sees no sales", r.ok && r.r.rows[0].n === 0, errText(r));
r = await as(M, (q) => q("select count(*)::int n from reply_templates"));
check("admissions reads reply templates", r.ok && r.r.rows[0].n === 3, errText(r));
r = await as(M, (q) => q("insert into storage.objects (bucket_id, name) values ('media', 'library/b.jpg')"));
check("any staff member can upload media", r.ok, errText(r));
r = await as(M, (q) => q("delete from storage.objects where bucket_id = 'media'"));
check("admissions cannot delete media", r.ok && r.r.rowCount === 0, errText(r));

// ---------------------------------------------------------------- hub
r = await as(H, (q) => q("insert into products (name, category, price_naira, stock_qty) values ('Arduino Uno', 'chargers-cables', 15000, 5) returning id, in_stock", []));
check("hub adds a counted product (in stock)", r.ok && r.r.rows[0].in_stock === true, errText(r));
const productId = r.ok ? r.r.rows[0].id : null;
r = await as(H, (q) => q("insert into sales (product_id, quantity) values ($1, 2) returning id, item, unit_price_naira, total_naira", [productId]));
const sale = r.ok ? r.r.rows[0] : null;
check("sale fills item and price from the product", r.ok && sale.item === "Arduino Uno" && sale.unit_price_naira === 15000 && Number(sale.total_naira) === 30000, errText(r));
const stock = async () => (await one("select stock_qty, in_stock from products where id = $1", [productId]));
check("sale counts stock down", (await stock()).stock_qty === 3);
await as(H, (q) => q("update sales set quantity = 3 where id = $1", [sale?.id]));
check("changing the quantity adjusts stock", (await stock()).stock_qty === 2);
await as(H, (q) => q("delete from sales where id = $1", [sale?.id]));
check("deleting the sale restores stock", (await stock()).stock_qty === 5);
await as(H, (q) => q("insert into sales (product_id, quantity) values ($1, 6)", [productId]));
const st = await stock();
check("overselling goes negative and marks out of stock", st.stock_qty === -1 && st.in_stock === false, JSON.stringify(st));
const serviceId = (await one("select id from hub_services order by sort limit 1")).id;
r = await as(H, (q) => q("insert into sales (service_id) values ($1)", [serviceId]));
check("service with no price needs a price typed in", !r.ok && r.error.code === "23502", errText(r));
r = await as(H, (q) => q("insert into sales (service_id, unit_price_naira, quantity) values ($1, 200, 10) returning item, total_naira", [serviceId]));
check("service sale fills the item name", r.ok && r.r.rows[0].item === "High-speed internet & workstation use" && Number(r.r.rows[0].total_naira) === 2000, errText(r));
r = await as(H, (q) => q("insert into sales (product_id, service_id, unit_price_naira) values ($1, $2, 1)", [productId, serviceId]));
check("a sale is a product or a service, not both", !r.ok && r.error.code === "23514", errText(r));
r = await as(H, (q) => q("select count(*)::int n from learners"));
check("hub sees no learners", r.ok && r.r.rows[0].n === 0, errText(r));
r = await as(H, (q) => q("select count(*)::int n from reply_templates"));
check("hub sees no reply templates", r.ok && r.r.rows[0].n === 0, errText(r));
r = await as(H, (q) => q("delete from storage.objects where bucket_id = 'media' and name = 'library/a.jpg'"));
check("hub (media edit) deletes media", r.ok && r.r.rowCount === 1, errText(r));

// ---------------------------------------------------------------- tasks
r = await as(H, (q) => q("insert into tasks (title, assigned_to, link) values ('Order more Arduino boards', $1, '/dashboard/products') returning id, created_by", [ids.admissions]));
check("staff add tasks (creator recorded)", r.ok && r.r.rows[0].created_by === ids.hub, errText(r));
const taskId = r.ok ? r.r.rows[0].id : null;
r = await as(M, (q) => q("update tasks set status = 'done' where id = $1 returning completed_at", [taskId]));
check("assignee completes a task", r.ok && r.r.rows[0]?.completed_at !== null, errText(r));
r = await as(E, (q) => q("update tasks set title = 'x' where id = $1", [taskId]));
check("others can't change someone else's task", r.ok && r.r.rowCount === 0, errText(r));
r = await as(E, (q) => q("select count(*)::int n from tasks"));
check("everyone sees the team's tasks", r.ok && r.r.rows[0].n === 1, errText(r));
r = await as(E, (q) => q("select assigned_name, created_name from task_summary where id = $1", [taskId]));
check("task summary shows who it's for and from", r.ok && r.r.rows[0]?.assigned_name === "Amaka Admissions" && r.r.rows[0]?.created_name === "Hassan Hub", errText(r));
r = await as(E, (q) => q("insert into tasks (title, created_by) values ('Spoof', $1)", [ids.admissions]));
check("can't create a task as someone else", !r.ok && r.error.code === "42501", errText(r));
r = await as(E, (q) => q("insert into tasks (title, link) values ('Bad link', 'javascript:alert(1)')"));
check("task links must be dashboard pages", !r.ok && r.error.code === "23514", errText(r));

// ---------------------------------------------------------------- admin
r = await as(A, (q) => q("update programmes set accreditation_status = 'proposed', management_authorized = true where slug = 'robotics-embedded-systems'"));
check("admin changes accreditation", r.ok && r.r.rowCount === 1, errText(r));
r = await as(A, (q) => q("update programmes set management_authorized = true where slug = 'nd-computer-science' and accreditation_wording is not null"));
check("admin authorises the proposed ND wording", r.ok && r.r.rowCount === 1, errText(r));
r = await as(A, (q) => q("update programmes set accreditation_wording = 'NBTE-accredited' where slug = 'professional-certificate-cybersecurity'"));
check("certificates can't be described as NBTE-accredited", !r.ok && r.error.code === "23514", errText(r));
r = await as(A, (q) => q("update programmes set qualification_type = 'professional_certificate' where slug = 'nd-computer-science'"));
check("NBTE wording can't move onto a certificate", !r.ok && r.error.code === "23514", errText(r));
r = await as(A, (q) => q("update site_settings set portal_url = 'http://portal.example.com' where id = 1"));
check("Student Login link must be https", !r.ok && r.error.code === "23514", errText(r));
r = await as(A, (q) => q("update profiles set role = 'editor' where id = $1", [ids.admin]));
check("can't demote the last administrator", !r.ok && /administrator/.test(r.error.message), errText(r));
r = await as(A, (q) => q("update profiles set active = false where id = $1", [ids.admin]));
check("can't deactivate the last administrator", !r.ok, errText(r));
r = await as(A, (q) => q("delete from staff_roles where key = 'editor'"));
check("built-in roles can't be deleted", !r.ok && /Built-in/.test(r.error.message), errText(r));
r = await as(A, async (q) => {
  await q("insert into staff_roles (key, label, description) values ('finance', 'Finance', 'Fees and sales reports')");
  await q("insert into role_access (role, area, level) values ('finance', 'fees', 'view'), ('finance', 'sales', 'view')");
  await q("update profiles set role = 'finance' where id = $1", [ids.hub]);
});
check("admin creates a custom role and assigns it", r.ok, errText(r));
r = await as(H, (q) => q("select public.has_access('fees') fv, public.has_access('fees', 'edit') fe, public.has_access('boutique') b"));
check("custom role permissions apply", r.ok && r.r.rows[0].fv && !r.r.rows[0].fe && !r.r.rows[0].b, errText(r) + JSON.stringify(r.r?.rows?.[0]));
r = await as(H, (q) => q("select count(*)::int n, count(learner_name)::int named from payment_summary"));
check("fees-only role still sees payments (names hidden without learner access)", r.ok && r.r.rows[0].n === 1 && r.r.rows[0].named === 0, errText(r) + JSON.stringify(r.r?.rows?.[0]));
r = await as(H, (q) => q("insert into payments (enrolment_id, amount_naira) values ($1, 100)", [enrolmentId]));
check("view-only role can't record payments", !r.ok && r.error.code === "42501", errText(r));
r = await as(A, (q) => q("delete from staff_roles where key = 'finance'"));
check("a role in use can't be deleted", !r.ok && r.error.code === "23503", errText(r));
await as(A, (q) => q("update profiles set role = 'hub' where id = $1", [ids.hub]));
r = await as(A, (q) => q("delete from payments where enrolment_id = $1", [enrolmentId]));
check("admin can delete a payment", r.ok && r.r.rowCount === 1, errText(r));
r = await as(A, (q) => q("update site_settings set whatsapp = '2348031234567', announcement_on = true, announcement_text = 'Registration open' where id = 1"));
check("admin updates site settings", r.ok && r.r.rowCount === 1, errText(r));
r = await as(A, (q) => q("update site_settings set whatsapp = '+234 803' where id = 1"));
check("bad WhatsApp number refused", !r.ok && r.error.code === "23514", errText(r));
r = await as(anon, (q) => q("select whatsapp, announcement_text from site_settings"));
check("public reads settings", r.ok && r.r.rows[0].whatsapp === "2348031234567", errText(r));
r = await as(A, (q) => q("select count(*)::int n from activity"));
check("admin reads the whole history", r.ok && r.r.rows[0].n > 10, errText(r));
const webForm = await one("select actor_name from activity where entity = 'enquiries' and action = 'create' limit 1");
check("website submissions logged as 'Website form'", webForm?.actor_name === "Website form", JSON.stringify(webForm));
const seedLogged = await one("select count(*)::int n from activity where actor_name = 'System'");
check("setup/seed changes aren't logged", seedLogged.n === 0, JSON.stringify(seedLogged));

// ---------------------------------------------------------------- deactivated & stranger
r = await as(F, (q) => q("select public.is_staff() s, (select count(*)::int from bootcamps) n"));
check("deactivated staff lose access", r.ok && r.r.rows[0].s === false && r.r.rows[0].n === 33, errText(r) + JSON.stringify(r.r?.rows?.[0]));
r = await as(F, (q) => q("update bootcamps set title = 'x' where slug = 'drone-basics'"));
check("deactivated staff can't edit", r.ok && r.r.rowCount === 0, errText(r));
r = await as(S, (q) => q("select (select count(*)::int from learners) l, (select count(*)::int from programmes) p"));
check("signed-up stranger sees only public content", r.ok && r.r.rows[0].l === 0 && r.r.rows[0].p === 6, errText(r));
r = await as(S, (q) => q("insert into enquiries (type, full_name, phone, consent, status) values ('general', 'Stranger', '0809 000 0000', true, 'closed')"));
check("stranger's enquiry is forced to new", r.ok && (await one("select status from enquiries where full_name = 'Stranger'")).status === "new", errText(r));

// ---------------------------------------------------------------- phone matching
r = await as(M, (q) => q("select kind, label from phone_matches($1) order by kind", ["+234 803 000 0001"]));
check("phone search matches however the number was typed", r.ok && r.r.rows.some((x) => x.kind === "enquiry") && r.r.rows.some((x) => x.kind === "learner"), errText(r) + JSON.stringify(r.r?.rows));
r = await as(E, (q) => q("select count(*)::int n from phone_matches($1)", ["08030000001"]));
check("phone search only shows what the role may see", r.ok && r.r.rows[0].n === 0, errText(r));
r = await as(anon, (q) => q("select * from phone_matches($1)", ["08030000001"]));
check("the public can't use phone search", !r.ok && r.error.code === "42501", errText(r));

// ---------------------------------------------------------------- numbering & text
r = await as(M, (q) => q("insert into learners (full_name) values ($1) returning student_no", ["A"]));
check("an invalid learner is refused", !r.ok && r.error.code === "23514", errText(r));
r = await as(M, (q) => q("insert into learners (full_name) values ($1) returning student_no", ["Second Learner"]));
check("student numbers have no gaps after refused saves", r.ok && /-0002$/.test(r.r.rows[0].student_no), errText(r) + (r.ok ? r.r.rows[0].student_no : ""));
const cv = await one("select title from hub_services where title like 'CV%'");
check("seed text keeps accents and symbols (UTF-8)", cv?.title === "CV / résumé preparation", JSON.stringify(cv));

// ---------------------------------------------------------------- re-running setup keeps everything
await db.query("delete from faqs where id = (select id from faqs order by sort limit 1)");
const before = await one("select (select count(*) from faqs)::int f, (select count(*) from learners)::int l, (select count(*) from role_access)::int ra, (select count(*) from bootcamps)::int b, (select count(*) from activity)::int a");
await db.query(setupSql);
const after = await one("select (select count(*) from faqs)::int f, (select count(*) from learners)::int l, (select count(*) from role_access)::int ra, (select count(*) from bootcamps)::int b, (select count(*) from activity)::int a");
check("re-running setup.sql restores nothing and keeps data", JSON.stringify(before) === JSON.stringify(after), `${JSON.stringify(before)} → ${JSON.stringify(after)}`);
const rel = await one("select (select relrowsecurity from pg_class where oid = 'public.learners'::regclass) l, (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity)::int unprotected");
check("every public table has row-level security", rel.l && rel.unprotected === 0, JSON.stringify(rel));

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) console.log("Failures:\n  " + failures.join("\n  "));
await db.end();
await server.query(`drop database if exists ${TEST_DB} with (force)`);
await server.end();
process.exitCode = failures.length ? 1 : 0;
