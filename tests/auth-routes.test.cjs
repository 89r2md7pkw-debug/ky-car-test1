const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const code=fs.readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8");
const route=code.match(/function allowedRoute\(route,user,status,admin\) \{[\s\S]*?\n\}/)[0];
const company=code.match(/function companyEmail\(email\) \{[\s\S]*?\n\}/)[0];
const c=vm.createContext({});
vm.runInContext('const PROTECTED_ROUTES = new Set(["dashboard","account","rental","admin"]);\n'+company+'\n'+route,c);
const user={email:"test@ky-post.com",email_confirmed_at:"2026-12-18"};
const cases=[
["dashboard",null,undefined,false,"login"],["admin",null,undefined,false,"login"],["rental",null,undefined,false,"login"],
["dashboard",{...user,email:"test@example.com"},"approved",true,"login"],
["dashboard",{email:user.email},"approved",true,"login"],
["dashboard",user,"draft",false,"dashboard"],["account",user,"pending",false,"account"],
["rental",user,"draft",false,"dashboard"],["rental",user,"pending",false,"dashboard"],
["rental",user,"rejected",false,"dashboard"],["rental",user,"disabled",false,"dashboard"],
["rental",user,"approved",false,"rental"],["admin",user,"approved",false,"dashboard"],
["admin",user,"disabled",true,"dashboard"],["admin",user,"admin",true,"admin"],
["invalid",user,"approved",false,"dashboard"]];
for(const [path,who,status,admin,expected] of cases)assert.equal(c.allowedRoute(path,who,status,admin),expected);
console.log(cases.length+" route authorization cases passed");
