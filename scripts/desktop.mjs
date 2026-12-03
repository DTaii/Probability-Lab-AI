import {spawn} from "node:child_process";
const args=process.argv.slice(2);
if(args.length && !(args.length===2 && args[0]==="--port" && /^\d+$/.test(args[1]))) throw Error("Chỉ hỗ trợ tùy chọn --port.");
const child=spawn(process.execPath,["node_modules/next/dist/bin/next","dev","--webpack","-H","127.0.0.1",...args],{stdio:"inherit",env:{...process.env,LAB_DESKTOP:"1"}});
child.on("exit",code=>process.exit(code??0));