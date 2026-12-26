let active = false, timer, last = new Map()
const route = () => location.pathname.match(/^\/channels\/(\d+)\/(\d+)/)
async function scan() {
  const match = route()
  if (!active || !match) return
  const [,guild,channel] = match
  const updates = {}
  for (const el of document.querySelectorAll('li[id^="chat-messages-"]')) {
    const id = el.id.match(/^chat-messages-(\d+)-(\d+)$/)
    if (!id || id[1] !== channel) continue
    const body = el.querySelector('[id="message-content-'+id[2]+'"]')
    if (!body) continue
    const text = body.textContent.trim()
    if (!text || last.get(el.id) === text) continue
    updates['msg:'+el.id] = {guild,channel,id:id[2],time:el.querySelector('time')?.dateTime || null,author:el.querySelector('[id^="message-username-"]')?.textContent || null,text}
  }
  if (!Object.keys(updates).length) return
  try {
    await chrome.storage.local.set(updates)
    for (const [key,row] of Object.entries(updates)) last.set(key.slice(4),row.text)
    if (last.size>2000) last.clear()
  } catch(e) { console.error(e); chrome.storage.local.set({failure:String(e)}).catch(()=>{}) }
}
function schedule(){
  if(active && !timer) timer=setTimeout(()=>{timer=null;scan()},250)
}
function toggle(value){active=!!value; last.clear(); schedule()}
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area==='local' && changes.enabled) toggle(changes.enabled.newValue)
})
new MutationObserver(schedule).observe(document.documentElement,{subtree:true,childList:true,characterData:true})
chrome.storage.local.get('enabled').then(x=>toggle(x.enabled))
