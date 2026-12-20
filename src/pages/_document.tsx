import { Head, Html, Main, NextScript } from 'next/document';
import Script from 'next/script';

function MyDocument() {
  return (
    <Html lang="ru">
      <Head>
        <meta name="description" content="UNICOM MARKET — одноразовая посуда и упаковка оптом в Telegram" />
        <meta name="theme-color" content="#efe3d6" />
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
