export function smart(input){
 const str=input.toLowerCase().replace(/\s/g,"").replace(/[＋]/g,"+").replace(/[−－]/g,"-").replace(/[×]/g,"*").replace(/[÷]/g,"/");
 const tokens=str.match(/\d+(?:\.\d+)?(?:小时|分钟|秒钟|天|时|分|秒|[dhms])?|[+\-*/]/g)||[];
 if(tokens.join("")!==str||!tokens.length)throw Error("请输入有效时间表达式");
 const factors={天:86400,d:86400,小时:3600,时:3600,h:3600,分钟:60,分:60,m:60,秒钟:1,秒:1,s:1};
 let i=0;
 function atom(){let value=0,kind=null;while(i<tokens.length){const m=tokens[i].match(/^(\d+(?:\.\d+)?)(.*)$/);if(!m)break;const unit=m[2];if(kind===0||(!unit&&kind!==null))throw Error("请检查时间单位");kind=unit?1:0;value+=Number(m[1])*(unit?factors[unit]:1);i++;if(!unit)break;}if(kind===null)throw Error("缺少时间或数字");return {value,kind};}
 function product(){let a=atom();while(["*","/"].includes(tokens[i])){const op=tokens[i++],b=atom();if(op==="*"&&a.kind+b.kind===2||op==="/"&&(b.kind||!b.value))throw Error("请使用普通数字乘除时间");a={value:op==="*"?a.value*b.value:a.value/b.value,kind:Math.max(a.kind,b.kind)};}return a;}
 let a=product();while(["+","-"].includes(tokens[i])){const op=tokens[i++],b=product();if(a.kind!==b.kind)throw Error("加减两边都需要时间单位");a.value+=op==="+"?b.value:-b.value;}
 if(i!==tokens.length||!a.kind||!Number.isFinite(a.value))throw Error("请输入有效时间表达式");return a.value;
}
export function format(seconds){if(!Number.isFinite(seconds)||Math.abs(seconds)>Number.MAX_SAFE_INTEGER)throw Error("时间超出范围");const sign=seconds<0?"−":"";let s=Math.round(Math.abs(seconds)*1000)/1000;const h=Math.floor(s/3600);s-=h*3600;const m=Math.floor(s/60);s=Math.round((s-m*60)*1000)/1000;return sign+([h?h+" 小时":"",m?m+" 分钟":"",s?s+" 秒":""].filter(Boolean).join(" ")||"0 分钟");}
export function elapsed(start,end,rest,next){const d=end-start+((next||end<start)?1440:0)-rest;if(d<0)throw Error("休息时间不能超过总时长");return d*60;}
if(typeof document!=="undefined"&&document.querySelector("#tc-form")){
 const $=id=>document.getElementById(id),form=$("tc-form"),rows=$("tc-rows");let mode=0;
 const number=el=>{if(el.validity.badInput||!el.validity.valid)throw Error("请输入有效的非负数字");return Number(el.value||0);};
 const clock=id=>{const v=$(id).value;if(!v)throw Error("请选择时间");const [h,m]=v.split(":").map(Number);return h*60+m;};
 const add=()=>{const row=document.createElement("div");row.className="tc-row tc-add-row";row.innerHTML='<button type="button" class="tc-op" value="1" aria-label="加法，点击切换为减法">+</button><div class="field"><input type="number" min="0" step="any" inputmode="decimal" placeholder="小时" aria-label="小时"></div><div class="field"><input type="number" min="0" step="any" inputmode="decimal" placeholder="分钟" aria-label="分钟"></div><button type="button" aria-label="删除此组">×</button>';const op=row.querySelector(".tc-op");op.onclick=()=>{op.value=op.value==="1"?"-1":"1";op.textContent=op.value==="1"?"+":"−";op.setAttribute("aria-label",op.value==="1"?"加法，点击切换为减法":"减法，点击切换为加法");refresh();};row.querySelector("button:last-child").onclick=()=>{if(rows.children.length>2){row.remove();refresh();}};rows.append(row);};
 const copySummary=(main,detail)=>{
 const title="时间计算器 · "+["时间换算","时间加减","时长计算","时间推算"][mode];
 let lines=[];
 if(mode===0){
 const expr=$("tc-smart").value.trim(),unit=$("tc-unit");
 const input=expr||(unit.value==="mix"?[0,1,2].map((i)=>number($("tc-m"+i))+" "+["小时","分钟","秒"][i]).join(" "):$("tc-value").value+" "+unit.selectedOptions[0].textContent);
 lines=[input+" = "+main,detail];
 }else if(mode===1){
 lines=[...rows.children].map((row,i)=>{const [h,m]=row.querySelectorAll("input");return {i,h,m,op:row.querySelector(".tc-op").value};}).filter(({h,m})=>h.value!==""||m.value!=="").map(({i,h,m,op})=>(op==="1"?"＋ ":"－ ")+number(h)+" 小时 "+number(m)+" 分钟");
 lines.push("────────────","＝ "+main,detail);
 }else if(mode===2){
 const start=clock("tc-start"),end=clock("tc-end"),next=$("tc-next").checked||end<start;
 lines=["开始时间："+$("tc-start").value,"结束时间："+(next?"次日 ":"")+$("tc-end").value,"总时长："+format(elapsed(start,end,0,next)),"扣除休息："+number($("tc-rest"))+" 分钟","实际时长："+main,detail];
 }else{
 lines=["起始时间："+$("tc-clock").value,($("tc-dir").value==="1"?"＋ ":"－ ")+number($("tc-p0"))+" 小时 "+number($("tc-p1"))+" 分钟","结果："+detail+" "+main];
 }
 return [title,"",...lines].join("\n");
 };
 const show=(main,detail="",valid=false)=>{$("tc-result").textContent=main;$("tc-detail").textContent=detail;$("result").dataset.copyText=valid?copySummary(main,detail):"";const b=$("copy-result-btn");if(b)b.disabled=!valid;};
 function refresh(){try{let s;const unit=$("tc-unit").value;$("tc-mix").hidden=unit!=="mix";$("tc-value").hidden=unit==="mix";if(mode===0){const expr=$("tc-smart").value.trim();if(expr)s=smart(expr);else if(unit==="mix"){if(![0,1,2].some(i=>$("tc-m"+i).value))return show("请输入时间");s=[3600,60,1].reduce((a,f,i)=>a+f*number($("tc-m"+i)),0);}else{if(!$("tc-value").value)return show("请输入时间");s=number($("tc-value"))*Number(unit);}}
 else if(mode===1){if(!rows.querySelector("input:not([type=hidden])")||![...rows.querySelectorAll("input")].some(e=>e.value))return show("请输入时间");s=[...rows.children].reduce((a,r,i)=>{const [h,m]=r.querySelectorAll("input");return a+Number(r.querySelector(".tc-op").value)*(number(h)*3600+number(m)*60);},0);}
 else if(mode===2)s=elapsed(clock("tc-start"),clock("tc-end"),number($("tc-rest")),$("tc-next").checked);
 else {const t=clock("tc-clock")+Number($("tc-dir").value)*(number($("tc-p0"))*60+number($("tc-p1")));if(!Number.isSafeInteger(t))throw Error("时间超出范围");const d=Math.floor(t/1440),m=(t%1440+1440)%1440;return show(String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0"),d===0?"当天":d===1?"次日":d===-1?"前一天":Math.abs(d)+" 天"+(d>0?"后":"前"),true);}
 const f=x=>Number(x.toFixed(6)).toString();show(format(s),f(s/60)+" 分钟 · "+f(s/3600)+" 小时 · "+f(s)+" 秒 · "+f(s/86400)+" 天",true);}catch(e){show(e.message);}}
 const switchMode=i=>{mode=i;document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.mode)===i)));document.querySelectorAll("[data-panel]").forEach(p=>p.hidden=Number(p.dataset.panel)!==i);try{localStorage.setItem("openaa_time_mode",String(i));}catch{}refresh();};
 add();add();
 $("tc-add").onclick=()=>{if(rows.children.length<100)add();refresh();};form.addEventListener("input",refresh);form.addEventListener("change",refresh);
 $("tc-clear").onclick=()=>{const panel=document.querySelector('[data-panel="'+mode+'"]');panel.querySelectorAll("input").forEach(e=>{e.value="";e.checked=false;});if(mode===1){rows.replaceChildren();add();add();}refresh();};
 document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>switchMode(Number(b.dataset.mode)));let saved=0;try{saved=Number(localStorage.getItem("openaa_time_mode"));}catch{}switchMode([0,1,2,3].includes(saved)?saved:0);
}