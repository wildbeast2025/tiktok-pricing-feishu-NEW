// ===== 取消授权验证 =====

const forwardBtn=document.getElementById("forwardBtn");
const reverseBtn=document.getElementById("reverseBtn");
const forwardPanel=document.getElementById("forwardPanel");
const reversePanel=document.getElementById("reversePanel");

forwardBtn.addEventListener("click",()=>{
  forwardBtn.classList.add("active");
  reverseBtn.classList.remove("active");
  forwardPanel.classList.add("show");
  reversePanel.classList.remove("show");
});
reverseBtn.addEventListener("click",()=>{
  reverseBtn.classList.add("active");
  forwardBtn.classList.remove("active");
  reversePanel.classList.add("show");
  forwardPanel.classList.remove("show");
});

let rates={GBP:9.0,EUR:7.8,JPY:0.048};
async function fetchRates(){
  try{
    const res=await fetch('https://api.exchangerate.host/latest?base=CNY');
    const data=await res.json();
    rates={
      GBP:1/data.rates.GBP,
      EUR:1/data.rates.EUR,
      JPY:1/data.rates.JPY
    };
  }catch(e){}
  const el=document.getElementById("liveRates");
  el.textContent=`💡 实时汇率（来自 Fixer） | GBP ${rates.GBP.toFixed(2)} | EUR ${rates.EUR.toFixed(2)} | JPY ${rates.JPY.toFixed(3)}`;
  calcForward(); 
  calcReverse();
}

function getSymbol(c){
  switch(c){
    case 'GBP':return '£';
    case 'EUR':return '€';
    case 'JPY':return '¥';
    default:return '¥';
  }
}

// ===== 分段头程 + 按重末端逻辑 =====
const shippingRates={
  JPY:{
    normal:[{max:1,parcel:530,perKg:200},{max:2,parcel:520,perKg:240},{max:5,parcel:510,perKg:290},{max:10,parcel:500,perKg:295},{max:20,parcel:500,perKg:320},{max:30,parcel:500,perKg:325}],
    special:[{max:1,parcel:535,perKg:200},{max:2,parcel:520,perKg:435},{max:5,parcel:510,perKg:440},{max:10,parcel:500,perKg:465},{max:20,parcel:500,perKg:505},{max:30,parcel:500,perKg:505}],
    sensitive:[{max:1,parcel:535,perKg:330},{max:2,parcel:520,perKg:435},{max:5,parcel:510,perKg:440},{max:10,parcel:500,perKg:465},{max:20,parcel:500,perKg:505},{max:30,parcel:500,perKg:505}]
  },
  GBP:{
    normal:[{max:999,parcel:1.86,perKg:5.1}],
    special:[{max:999,parcel:1.86,perKg:5.91}],
    sensitive:[{max:999,parcel:1.86,perKg:5.91}]
  },
  EUR:{
    normal:[{max:999,parcel:3.3,perKg:4.1}],
    special:[{max:999,parcel:3.3,perKg:5.0}],
    sensitive:[{max:999,parcel:3.3,perKg:5.0}]
  }
};

function getShippingBand(c,g,w){
  const b=shippingRates[c][g];
  for(const i of b){
    if(w<=i.max)return i;
  }
  return b[b.length-1];
}

function calcShippingLocal(c,g,w){
  const b=getShippingBand(c,g,w);
  return {totalLocal:b.parcel+b.perKg*w,headCost:b.parcel,perKg:b.perKg};
}

function updateShippingDetail(id,c,g,w,fx){
  const s=getSymbol(c);
  const b=getShippingBand(c,g,w);
  const head=b.parcel,
        last=b.perKg*w,
        total=head+last;
  const totalRmb=total*fx;
  const formula=`运费 = ${head} + ${b.perKg} × ${w} = ${total.toFixed(1)} ${c}`;
  document.getElementById(id).innerHTML=`<div class="ship-header">运费明细（Cargo Cost Details）</div>
  <div class="ship-note">当前汇率：1 ${c} = ${fx.toFixed(3)} RMB<br>${formula}</div>
  <table class="shipping-table"><thead><tr><th>项目</th><th>数值（${c}）</th><th>折合人民币</th></tr></thead>
  <tbody><tr><td>头程固定费</td><td>${s}${head.toFixed(1)}</td><td>￥${(head*fx).toFixed(1)}</td></tr>
  <tr><td>末端派送费</td><td>${s}${last.toFixed(1)}</td><td>￥${(last*fx).toFixed(1)}</td></tr>
  <tr><td><b>总运费</b></td><td><b>${s}${total.toFixed(1)}</b></td><td><b>￥${totalRmb.toFixed(1)}</b></td></tr></tbody></table>`;
}

function calcForward(){
  const c=document.getElementById('country').value,
        g=document.getElementById('goods_type').value;
  const cost=parseFloat(document.getElementById('cost_forward').value)||0;
  const w=parseFloat(document.getElementById('weight_forward').value)||0;
  const mode=document.getElementById('price_mode_forward').value;
  const mPct=parseFloat(document.getElementById('margin_forward').value)||0;
  const fix=parseFloat(document.getElementById('profit_forward').value)||0;
  const ad=parseFloat(document.getElementById('adcost_forward').value)||0;
  const comm=parseFloat(document.getElementById('commission_forward').value)||0;
  const creator=parseFloat(document.getElementById('creator_forward').value)||0;
  const ret=parseFloat(document.getElementById('return_forward').value)||0;
  const fx=rates[c]||9.0;

  const ship=calcShippingLocal(c,g,w);
  const eff=cost+ship.totalLocal*fx+ad;  // 总成本（产品+运费+广告）

  const take=1-(comm/100)-(creator/100)-(ret/100); // 实际留存比例
  const margin=mPct/100;

  // 理论销售额（人民币），未扣平台/达人/退货
  let rev=(mode==='margin') ? eff/(1-margin) : eff+fix;

  // 本地币售价（考虑平台/达人/退货后对应到本地货币）
  const local=rev/(take*fx);

  document.getElementById('priceLocal_forward').textContent=getSymbol(c)+local.toFixed(1);
  document.getElementById('priceRMB_forward').textContent="≈ "+(local*fx).toFixed(1)+" RMB";

  // 实际到账（扣平台、达人、退货）后的销售收入（人民币）
  const saleRMB = rev * take;

  // 真实利润 = 实际收入 - 总成本
  const profit = saleRMB - eff;

  const pe=document.getElementById('profitCNY_forward');
  if(pe) pe.textContent="￥"+profit.toFixed(1);

  updateShippingDetail("shipping_forward",c,g,w,fx);
}

function calcReverse(){
  const c=document.getElementById('country').value,
        g=document.getElementById('goods_type').value;
  const s=parseFloat(document.getElementById('sell_reverse').value)||0;
  const w=parseFloat(document.getElementById('weight_reverse').value)||0;
  const cost=parseFloat(document.getElementById('cost_reverse').value)||0;
  const ad=parseFloat(document.getElementById('adcost_reverse').value)||0;
  const comm=parseFloat(document.getElementById('commission_reverse').value)||0;
  const creator=parseFloat(document.getElementById('creator_reverse').value)||0;
  const ret=parseFloat(document.getElementById('return_reverse').value)||0;
  const fx=rates[c]||9.0;

  const ship=calcShippingLocal(c,g,w);
  const eff=cost+ship.totalLocal*fx+ad;

  // 实际收入（人民币）：售价 × 汇率 ×（1 - 平台 - 达人 - 退货）
  const rev=s*fx*(1-(comm/100)-(creator/100)-(ret/100));

  const prof=rev-eff;
  const rate=rev>0 ? (prof/rev*100) : 0;

  document.getElementById('profitAmount_reverse').textContent=prof.toFixed(1)+" RMB";
  document.getElementById('profitRate_reverse').textContent=rate.toFixed(1)+" %";

  updateShippingDetail("shipping_reverse",c,g,w,fx);
}

// 监听输入变化，双向联动正向&反向面板
['country','goods_type','cost_forward','weight_forward','price_mode_forward','margin_forward','profit_forward','adcost_forward','commission_forward','creator_forward','return_forward']
.forEach(id=>{
  const el=document.getElementById(id);
  if(el){
    el.addEventListener('input',()=>{
      calcForward();
      calcReverse();
    });
  }
});

['sell_reverse','weight_reverse','cost_reverse','adcost_reverse','commission_reverse','creator_reverse','return_reverse']
.forEach(id=>{
  const el=document.getElementById(id);
  if(el){
    el.addEventListener('input',()=>{
      calcForward();
      calcReverse();
    });
  }
});

window.onload=async()=>{
  await fetchRates();
  calcForward();
  calcReverse();
};
