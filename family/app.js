(function(){'use strict';
var $=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return[].slice.call((r||document).querySelectorAll(s))};
if(location.protocol==='http:'&&!/^(localhost|127\.)/.test(location.hostname)){location.replace('https:'+location.href.slice(5));return}
var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
function medallion(){var o='',R=150,k=0,c=['#FFB51F','#fff','#FFD978'];
 for(var r=R;r>12;r-=15,k++){var n=Math.max(6,Math.floor(2*Math.PI*r/15)),g='';for(var i=0;i<n;i++){var a=2*Math.PI*(i+.5*(k%2))/n;g+='<circle cx="'+(200+r*Math.cos(a)).toFixed(1)+'" cy="'+(200+r*Math.sin(a)).toFixed(1)+'" r="'+(k%3?4.6:6)+'" fill="'+c[k%3]+'"/>'}o='<g class="r" style="--i:'+(11-k)+'">'+g+'</g>'+o}
 var p='';for(i=0;i<12;i++){a=2*Math.PI*i/12;[[166,5],[179,7],[191,3.6]].forEach(function(d){p+='<circle cx="'+(200+d[0]*Math.cos(a)).toFixed(1)+'" cy="'+(200+d[0]*Math.sin(a)).toFixed(1)+'" r="'+d[1]+'" fill="'+c[i%2]+'"/>'})}
 return'<svg viewBox="0 0 400 400" aria-hidden="true">'+o+'<g class="r" style="--i:12">'+p+'</g><circle cx="200" cy="200" r="8" fill="#fff"/></svg>'}
/* every person gets a dot pattern of their own */
function dot(name,g){var s=7,i;for(i=0;i<name.length;i++)s=(s*31+name.charCodeAt(i))>>>0;
 var P=g==='f'?['#CF1763','#FFB51F','#B3202C']:['#006B73','#FFB51F','#2B1F63'],o='<circle cx="32" cy="32" r="32" fill="'+P[0]+'"/>';
 [25,17,9].forEach(function(r,k){var v=(s>>(k*5))&31,n=[12,8,5][k]+v%([7,5,3][k]),c=k===1?'#fff':P[1];if(v&1&&k===0)c='#fff';for(var j=0;j<n;j++){var a=2*Math.PI*j/n+k*.3;o+='<circle cx="'+(32+r*Math.cos(a)).toFixed(1)+'" cy="'+(32+r*Math.sin(a)).toFixed(1)+'" r="'+[3,2.8,2.2][k]+'" fill="'+c+'"/>'}});
 return'<span class="dot"><svg viewBox="0 0 64 64" aria-hidden="true">'+o+'<circle cx="32" cy="32" r="3" fill="#fff"/></svg></span>'}
function t(h,e,tag,c){return'<'+(tag||'span')+(c?' class="'+c+'"':'')+'><span class="h">'+h+'</span><span class="e">'+e+'</span></'+(tag||'span')+'>'}
$$('.med').forEach(function(m){m.innerHTML=medallion()});
var key=(location.hash||'').slice(1);if(!/^[A-Za-z0-9]{24}$/.test(key))key=store.get('fam-key')||'';
function fail(){$('#msg').innerHTML='यह परिवार का निजी पन्ना है।<br>लकी से पूरा लिंक माँगें।<br><br>This is a private family page.<br>Ask Lucky for the full link.'}
if(!key||!window.crypto||!crypto.subtle)return fail();
Promise.all([fetch('data.txt',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.text()}),crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)).then(function(d){return crypto.subtle.importKey('raw',d,'AES-GCM',false,['decrypt'])})]).then(function(a){
 var b=Uint8Array.from(atob(a[0].trim()),function(c){return c.charCodeAt(0)});return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},a[1],b.slice(12))}).then(function(d){store.set('fam-key',key);start(JSON.parse(new TextDecoder().decode(d)))}).catch(fail);
function start(D){
 var link=location.origin+location.pathname+'#'+key,P={},path=['jivan','badri','suwa','lucky'],cur='jivan',timer;
 D.people.forEach(function(p){P[p.id]=p;p.k=[]});D.people.forEach(function(p){if(p.par)P[p.par].k.push(p.id)});
 $('#app').innerHTML='<section class="s-pink"><div class="w"><div class="med">'+medallion()+'</div>'+D.hero+'</div></section><section id="tree"><div class="w">'+t('परिवार का पेड़','The family tree','h2')+t('किसी भी नाम को छुएँ','Tap any name to open their family','p','tip')+'<button class="btn go" id="walk">'+'<span class="h">लकी तक का रास्ता देखें</span><span class="e">Follow the line to Lucky</span></button><div id="view" aria-live="polite"></div></div></section>'+D.rest;
 $$('.s-red .med').forEach(function(m){m.innerHTML=medallion()});
 $('.bar').hidden=false;$('.nav').hidden=false;
 function rel(p){return p.g==='f'?t('पति','husband','p','with'):t('पत्नी','wife','p','with')}
 function render(id,quiet){cur=id;var p=P[id],c=[],q=p,o=p.g==='f'?'m':'f';while(q){c.unshift(q);q=P[q.par]}
  var h='';if(c.length>1)h+='<div class="crumb">'+c.map(function(x){return'<button data-id="'+x.id+'"'+(x.id===id?' aria-current="true"':'')+'><span class="h">'+x.h+'</span><span class="e">'+x.e+'</span></button>'}).join('')+'</div>';else h+='<div style="height:1.2rem"></div>';
  h+='<div class="stage"><svg class="lines" aria-hidden="true"></svg><div class="focus" tabindex="-1"><div class="pair">'+dot(p.e,p.g)+(p.sh?dot(p.se,o):'')+'</div>'+t(p.h,p.e,'p','nm')+(p.sh?rel(p)+t(p.sh,p.se,'p','sp'):'')+(p.nh?t(p.nh,p.ne,'p','fact'):'')+(p.st?t(p.st[0],p.st[1],'p',p.nh?'st':'fact st'):'')+'</div>';
  if(p.k.length){var n=p.k.length;h+=t(n===1?'बच्चे':n+' बच्चे',n===1?'Child':n+' children','p','kt')+'<ul class="kids'+(n===1?' one':'')+'">'+p.k.map(function(k,i){var x=P[k],m=x.k.length;return'<li><button class="card '+x.g+(path.indexOf(k)>0?' hot':'')+'" style="--i:'+i+'" data-id="'+k+'"><span class="pair">'+dot(x.e,x.g)+(x.sh?dot(x.se,x.g==='f'?'m':'f'):'')+'</span>'+t(x.h,x.e,'span','nm')+(x.sh?t(x.sh,x.se,'span','sp'):'')+(m&&!P[x.k[0]].end?'<span class="more">'+t(m+' बच्चे',m+' children')+'</span>':m?'<span class="more">'+t('आगे देखें','see more')+'</span>':'')+'</button></li>'}).join('')+'</ul>';
   if(id==='jivan')h+=t('बेटियों का सही क्रम पक्का नहीं है।','The daughters’ exact place in the order is not certain.','p','tip st')}
  else if(!p.end)h+='<div class="empty">'+(p.hid?t('छोटी पीढ़ी के नाम यहाँ नहीं दिखाए गए हैं।','Names of the younger generation are not shown here.','p'):t('इनके बच्चों के नाम हमें भेजें।','Please send us the names of their children.','p')+'<a class="wa" data-ask="'+p.h+' के परिवार के नाम:" href="#"><span class="h">WhatsApp पर भेजें</span><span class="e">Send on WhatsApp</span></a>')+'</div>';
  $('#view').innerHTML=h+'</div>';lines(true);if(!quiet){$('#view').scrollIntoView({behavior:'smooth',block:'start'});$('.focus').focus({preventScroll:true})}}
 function lines(draw){var s=$('.stage'),v=$('.lines');if(!s)return;v.classList.toggle('draw',draw===true);var S=s.getBoundingClientRect(),f=$('.focus').getBoundingClientRect(),C=$$('.card',s),x=S.width/2,y0=f.bottom-S.top-4,d='',last=y0;v.setAttribute('viewBox','0 0 '+S.width+' '+S.height);
  var B=C.map(function(c){return c.parentNode.getBoundingClientRect()}),single=B.length>1&&Math.abs(B[0].left-B[1].left)<4;
  B.forEach(function(b){var y=b.top-S.top+b.height/2,l=b.left-S.left,r=b.right-S.left;
   if(B.length===1||single||(l<x&&r>x)){last=Math.max(last,b.top-S.top+6);return}
   var left=r<=x+1,e=left?r-6:l+6,g=Math.min(26,Math.abs(x-e));last=Math.max(last,y-g);d+='<path pathLength="1" d="M'+x+' '+(y-g)+'Q'+x+' '+y+' '+(left?x-g:x+g)+' '+y+'H'+e+'"/>'});
  v.innerHTML=C.length?'<path pathLength="1" d="M'+x+' '+y0+'V'+last+'"/>'+d:''}
 function go(id){if(id===cur){$('#view').scrollIntoView({behavior:'smooth'});return}history.pushState({id:id},'',link);render(id)}
 function stop(){clearInterval(timer);timer=0}
 history.replaceState({id:'jivan'},'',link);render('jivan',true);
 addEventListener('popstate',function(e){stop();if(e.state&&P[e.state.id])render(e.state.id)});
 addEventListener('resize',function(){lines()});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){lines()});
 document.addEventListener('click',function(e){var b=e.target.closest('[data-id]'),a=e.target.closest('[data-ask]'),n=e.target.closest('[data-go]'),l=e.target.closest('[data-lang]');
  if(b){stop();go(b.dataset.id)}
  else if(a){e.preventDefault();window.open('https://wa.me/?text='+encodeURIComponent(a.dataset.ask+'\n'),'_blank','noopener')}
  else if(n){e.preventDefault();stop();$('#'+n.dataset.go).scrollIntoView({behavior:'smooth'})}
  else if(l)lang(l.dataset.lang)});
 $('#walk').onclick=function(){stop();var i=0;go(path[0]);timer=setInterval(function(){i++;if(i<path.length)go(path[i]);if(i>=path.length-1)stop()},2200)};
 ['wheel','touchstart'].forEach(function(w){addEventListener(w,function(e){if(timer&&!(e.target.closest&&e.target.closest('#walk')))stop()},{passive:true})});
 $('#share').onclick=function(){var x='हमारे परिवार का पेड़ / Our family tree';if(navigator.share)navigator.share({title:x,text:x,url:link}).catch(function(){});else window.open('https://wa.me/?text='+encodeURIComponent(x+'\n'+link),'_blank','noopener')};
 function lang(v){document.body.className=v;document.documentElement.lang=v==='en'?'en':'hi';store.set('fam-lang',v);$$('[data-lang]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.lang===v)});lines()}
 lang({hi:'hi',en:'en',both:'both'}[store.get('fam-lang')]||'both');
 var z=+(store.get('fam-size')||0)%3;function size(){document.documentElement.className=['','a2','a3'][z];lines()}size();$('#size').onclick=function(){z=(z+1)%3;store.set('fam-size',z);size()};
 if('IntersectionObserver'in window){var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting)$$('.nav a').forEach(function(a){a.classList.toggle('on',a.dataset.go===x.target.id)})})},{rootMargin:'-45% 0px -50% 0px'});['tree','devi','story','help'].forEach(function(i){io.observe($('#'+i))})}
}
})();
