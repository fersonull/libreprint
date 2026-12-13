/**
 * The shops this site can send files to; edit and redeploy to add one. Only these addresses are
 * ever used, so a crafted link cannot send a customer's documents anywhere else.
 */
export const SHOPS = [
  // `id` appears in links and saved tickets: letters, digits and dashes, and don't change it later.
  {
    id: "dev",
    name: "libreprint",
    area: "Pinamalayan",
    url: "https://libreprintv2.shares.zrok.io",
  },
  {
    id: "libreprintdev-calapan",
    name: "libreprintdev",
    area: "Calapan",
    url: "https://lpdevtest.shares.zrok.io",
  },
];
