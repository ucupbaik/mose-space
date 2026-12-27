module.exports = {
  apps: [
    {
      name: 'mose-official-space',
      script: './server/server.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        DOMAIN: 'mose-official.space',
        SITE_URL: 'https://mose-official.space',
        GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
        PAKASIR_PROJECT: 'mose',
        PAKASIR_API_KEY: process.env.PAKASIR_API_KEY,
      },
      watch: false,
      max_memory_restart: '1G',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
    }
  ]
};
