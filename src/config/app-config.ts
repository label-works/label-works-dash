import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "Label Works",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  version: packageJson.version,
  copyright: `© ${currentYear}, Label Works.`,
  meta: {
    title: "Label Works",
    description: "Manage and publish Facebook and Instagram content from one place.",
  },
};
