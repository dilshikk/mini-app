const { securityHeaders } = require('./security-headers');

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  async headers() {
    return securityHeaders;
  },
};
