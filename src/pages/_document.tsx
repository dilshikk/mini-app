import { Head, Html, Main, NextScript } from 'next/document';
import Script from 'next/script';

function MyDocument() {
  return (
    <Html lang="ru">
      <Head>
        <meta name="description" content="MADO — меню ресторана в Telegram" />
        <meta name="theme-color" content="#ffffff" />
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

export default MyDocument;
