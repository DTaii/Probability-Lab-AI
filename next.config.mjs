import { networkInterfaces } from "node:os";
const addresses = Object.values(networkInterfaces())
  .flat()
  .filter((x) => x && x.family === "IPv4" && !x.internal)
  .map((x) => x.address);
export default {
  allowedDevOrigins: addresses,
  devIndicators: false,
  poweredByHeader: false,
};
