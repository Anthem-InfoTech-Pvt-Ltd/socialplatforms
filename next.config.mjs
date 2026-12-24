
/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },

  images: {
    unoptimized: true,
  },

  serverExternalPackages: ['sharp', 'mssql'],

  outputFileTracingIncludes: {
    '/api/employee-posts/**': [
      './node_modules/sharp/**/*',
      './node_modules/@img/**/*',
      './node_modules/detect-libc/**/*',
      './node_modules/semver/**/*',
      './node_modules/mssql/**/*',
      './public/image/**/*',
    ],
  },
};

export default nextConfig;