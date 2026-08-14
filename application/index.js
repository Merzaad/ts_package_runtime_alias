import { test } from "package";

setInterval(() => {
  console.log(new Date().toLocaleTimeString());
  test();
}, 1000);
