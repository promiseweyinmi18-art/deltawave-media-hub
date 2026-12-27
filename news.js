async function loadDeltaWavePosts(){
  const latest=document.getElementById('latest-posts');
  const all=document.getElementById('all-posts');
  try{
    const response=await fetch('/content/posts.json',{cache:'no-store'});
    if(!response.ok) throw new Error('Could not load posts: '+response.status);
    const data=await response.json();
    const posts=Array.isArray(data.posts)?data.posts:[];
    const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const meta=post=>'<small>'+escapeHtml(post.category||'UPDATE')+' · '+escapeHtml(post.date||'')+'</small>';
    const card=post=>'<article class="post-card">'+meta(post)+'<h3>'+escapeHtml(post.title||'Untitled')+'</h3><p>'+escapeHtml(post.summary||'')+'</p></article>';
    const story=post=>'<article class="post-article">'+meta(post)+'<h2>'+escapeHtml(post.title||'Untitled')+'</h2><div class="post-body">'+String(post.body||post.summary||'').split(/\n\s*\n/).map(paragraph=>'<p>'+escapeHtml(paragraph).replace(/\n/g,'<br>')+'</p>').join('')+'</div></article>';
    if(latest) latest.innerHTML=posts.length?posts.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,3).map(card).join(''):'<p>New updates will be published here soon.</p>';
    if(all) all.innerHTML=posts.length?posts.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).map(story).join(''):'<p>There are no updates yet. Please check back soon.</p>';
  }catch(error){
    console.error('DeltaWave news loading error:',error);
    if(latest) latest.innerHTML='<p>News updates are temporarily unavailable. Please refresh the page shortly.</p>';
    if(all) all.innerHTML='<p>News updates are temporarily unavailable. Please refresh the page shortly.</p>';
  }
}
document.addEventListener('DOMContentLoaded',loadDeltaWavePosts);
