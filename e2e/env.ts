export const urls = {
  updates: process.env.UPDATES_SERVER_URL ?? "http://127.0.0.1:3100",
  production: process.env.PROD_URL ?? "http://127.0.0.1:8081",
  experiment: process.env.EXP_URL ?? "http://127.0.0.1:8082",
  dashboard: process.env.DASH_URL ?? "http://127.0.0.1:3200",
};
export const coach = { email: "coach@example.test", password: "demo-password-1" };
