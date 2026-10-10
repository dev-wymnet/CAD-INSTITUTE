import Script from "next/script";

// Brief §15: Google Analytics 4, switched on by setting NEXT_PUBLIC_GA_ID
// (a "G-XXXXXXX" measurement ID). Nothing loads while it is unset.
const gaId = process.env.NEXT_PUBLIC_GA_ID;

export function Analytics() {
  if (!gaId || !/^G-[A-Z0-9]+$/.test(gaId)) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${gaId}');`}
      </Script>
    </>
  );
}
