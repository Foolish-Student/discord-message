let active = false, timer, last = new Map()
const route = () => location.pathname.match(/^\/channels\/(\d+)\/(\d+)/)
// Tie the sidebar entry to the URL before reading names during SPA navigation.
function readNames(guild,channel) {
  const link = document.querySelector(`nav a[href="/channels/${guild}/${channel}"]`)
  const nav = link?.closest('nav')
  const channelName = link?.querySelector('[class*="channelName"], [class^="name_"]')?.textContent.trim()
  const heading = nav?.querySelector('header h1, header h2, header [class^="name_"]')?.textContent.trim()
  const title = document.title.match(/Discord \| #?([^|]+?) \| (.+)$/)
  const guildName = heading || (channelName && title?.[1] === channelName ? title[2] : null)
  return {guildName,channelName}
}
async function scan() {
  const match = route()
  if (!active || !match) return
  const [,guild,channel] = match
  const updates = {}
  const {guildName,channelName} = readNames(guild,channel)
  if (guildName && last.get('guild:'+guild)!==guildName) updates['guild:'+guild]=guildName
  if (channelName && last.get('channel:'+channel)!==channelName) updates['channel:'+channel]=channelName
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
    for (const [key,row] of Object.entries(updates)) last.set(key.startsWith("msg:") ? key.slice(4) : key, typeof row==="string" ? row : row.text)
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
