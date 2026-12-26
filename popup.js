const byId=id=>document.getElementById(id)
const rows=data=>Object.keys(data).filter(k=>k.startsWith('msg:')).map(k=>data[k])
const db=chrome.storage.local
function named(data,row){
 return {...row,guildName:data['guild:'+row.guild] || null,channelName:data['channel:'+row.channel] || null}
}
async function render(){
 const data=await db.get(null), list=rows(data)
 byId('status').textContent=(data.enabled?'记录已开启':'已暂停')+' · '+new Set(list.map(x=>x.channel)).size+' 个频道 · '+list.length+' 条文字消息'+(data.failure?' 写入失败，请先导出并清空。':'')
 const counts=new Map()
 for(const row of list){
   const item=counts.get(row.channel) || {row,count:0}
   item.count++
   counts.set(row.channel,item)
 }
 byId('channels').replaceChildren()
 for(const {row,count} of counts.values()){
   const {guildName,channelName}=named(data,row)
   const li=document.createElement('li')
   li.textContent=(guildName || row.guild)+' / #'+(channelName || row.channel)+' · '+count+' 条'
   li.title=row.guild+' / '+row.channel
   byId('channels').append(li)
 }
 byId('toggle').textContent=data.enabled?'暂停':'开始记录'
}
byId('toggle').onclick=async()=>db.set({enabled:!(await db.get('enabled')).enabled})
byId('save').onclick=async()=>{
 const data=await db.get(null)
 const list=rows(data).map(row=>named(data,row)).sort((a,b)=>Number(BigInt(a.id)-BigInt(b.id)))
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:'application/json'}))
 a.download='discord-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
byId('clear').onclick=async()=>{if(confirm('暂停记录并清空所有本地消息？'))await db.clear()}
chrome.storage.onChanged.addListener(render);render()
