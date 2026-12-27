import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const SUPABASE_URL='https://nvayuktkxenfxbtsyiat.supabase.co';
const SUPABASE_KEY='sb_publishable_EKZJrQrmsJCYM_n8TJgLsw_Jt_Wj8AK';
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY);
const $=s=>document.querySelector(s), msg=$('#account-message');
const say=(text,isError=false)=>{msg.textContent=text;msg.style.color=isError?'#b42318':'#176b42';};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let currentUser=null,isAdmin=false;
async function refresh(){
 const {data:{user}}=await supabase.auth.getUser(); currentUser=user;
 if(user){
  const {data:profile}=await supabase.from('profiles').select('display_name').eq('id',user.id).maybeSingle();
  const {data:admin}=await supabase.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
  isAdmin=!!admin;
  $('#auth-status').textContent='Signed in as '+(profile?.display_name||user.email)+(isAdmin?' — administrator access approved.':' — reader account.');
  $('#logout-btn').hidden=false; $('#admin-request-form').hidden=isAdmin; $('#admin-panel').hidden=!isAdmin;
  if(isAdmin) loadAdminPosts();
 }else{
  isAdmin=false;$('#auth-status').textContent='You are browsing as a guest. Sign in or create an account to comment.';
  $('#logout-btn').hidden=true;$('#admin-panel').hidden=true;$('#admin-request-form').hidden=false;
 }
}
$('#signup-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const {data,error}=await supabase.auth.signUp({email:f.get('email'),password:f.get('password'),options:{data:{display_name:f.get('name')}}});if(error)return say(error.message,true);say(data.session?'Account created. You are signed in.':'Account created. Check your email to confirm your address.');e.currentTarget.reset();await refresh();});
$('#login-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await supabase.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});if(error)return say(error.message,true);say('You are now signed in.');await refresh();});
$('#logout-btn').addEventListener('click',async()=>{const {error}=await supabase.auth.signOut();say(error?.message||'You have signed out.',!!error);await refresh();});
$('#claim-owner').addEventListener('click',async()=>{if(!currentUser)return say('Please create an account and sign in with the verified owner email first.',true);const {error}=await supabase.rpc('claim_initial_delta_admin');if(error)return say(error.message,true);say('Owner administrator access activated. Welcome to the DeltaWave newsroom.');await refresh();});
$('#admin-request-form').addEventListener('submit',async e=>{e.preventDefault();if(!currentUser)return say('Please sign in before requesting admin access.',true);const reason=new FormData(e.currentTarget).get('reason')||'';const {error}=await supabase.from('admin_requests').insert({user_id:currentUser.id,email:currentUser.email,reason,status:'pending'});say(error?(error.code==='23505'?'You already have an admin request awaiting review.':error.message):'Your request has been saved. The site owner must approve it before newsroom tools become available.',!!error);if(!error)await notifyOwner('admin_request',{reason});});
function slugify(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,150)||'story';}
async function loadAdminPosts(){const box=$('#admin-post-list');const {data,error}=await supabase.from('posts').select('id,title,status,created_at').order('created_at',{ascending:false});if(error){box.textContent=error.message;return;}box.innerHTML=data.length?data.map(p=>'<div class="post-card" style="margin:12px 0"><b>'+esc(p.title)+'</b><p>'+esc(p.status)+' · '+new Date(p.created_at).toLocaleDateString()+'</p><button class="button button-outline edit-post" data-id="'+p.id+'" style="color:#102b4d;border-color:#102b4d">Edit</button> <button class="button button-outline delete-post" data-id="'+p.id+'" style="color:#a21d1d;border-color:#a21d1d">Delete</button></div>').join(''):'No stories yet.';}
async function savePost(status){if(!isAdmin)return say('Administrator access required.',true);const form=$('#post-form'),f=new FormData(form),id=f.get('id'),title=f.get('title').trim();let image_url=null;const file=f.get('image');if(file&&file.size){if(file.size>5*1024*1024)return say('Please choose an image smaller than 5 MB.',true);const ext=file.name.split('.').pop().toLowerCase();const path=Date.now()+'-'+slugify(title)+'.'+ext;const {error:uploadError}=await supabase.storage.from('article-images').upload(path,file,{upsert:false,contentType:file.type});if(uploadError)return say('Image upload failed: '+uploadError.message,true);image_url=supabase.storage.from('article-images').getPublicUrl(path).data.publicUrl;}
const payload={title,slug:slugify(title),category:f.get('category')||'News',summary:f.get('summary'),body:f.get('body'),status,updated_at:new Date().toISOString(),published_at:status==='published'?new Date().toISOString():null,author_id:currentUser.id};if(image_url)payload.image_url=image_url;
let result=id?await supabase.from('posts').update(payload).eq('id',id):await supabase.from('posts').insert(payload);
if(result.error)return say(result.error.message,true);if(status==='published')await notifyOwner('story_published',{title});say(status==='published'?'Story published successfully.':'Draft saved successfully.');form.reset();form.elements.id.value='';form.elements.category.value='News';await loadAdminPosts();}
$('#post-form').addEventListener('submit',async e=>{e.preventDefault();await savePost('published');});
$('#save-draft').addEventListener('click',()=>savePost('draft'));
$('#clear-post').addEventListener('click',()=>{const f=$('#post-form');f.reset();f.elements.id.value='';f.elements.category.value='News';});
$('#admin-post-list').addEventListener('click',async e=>{const edit=e.target.closest('.edit-post'),del=e.target.closest('.delete-post');if(edit){const {data,error}=await supabase.from('posts').select('*').eq('id',edit.dataset.id).single();if(error)return say(error.message,true);const f=$('#post-form');['id','title','category','summary','body'].forEach(k=>f.elements[k].value=data[k]||'');f.scrollIntoView({behavior:'smooth'});}if(del&&confirm('Delete this story permanently?')){const {error}=await supabase.from('posts').delete().eq('id',del.dataset.id);say(error?.message||'Story deleted.',!!error);await loadAdminPosts();}});
supabase.auth.onAuthStateChange(()=>setTimeout(refresh,0));refresh();
