(() => {
  const KEY = 'pushup-data-v1';
  const $ = id => document.getElementById(id);
  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };
  const dateFromKey = key => {
    const [y,m,d] = key.split('-').map(Number);
    return new Date(y,m-1,d,12);
  };
  const fmtDate = key => dateFromKey(key).toLocaleDateString('pl-PL',{day:'numeric',month:'long'});
  const fmtShort = key => dateFromKey(key).toLocaleDateString('pl-PL',{weekday:'short'}).replace('.','');
  let state = {days:{}, goal:100};
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if(saved && saved.days && typeof saved.days === 'object') state = {...state,...saved};
  } catch(e) {}
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const sum = Object.values(state.days).reduce((a,b)=>a+(Number(b)||0),0);
  const today = () => Number(state.days[todayKey()] || 0);
  const keys = Object.keys(state.days).filter(k=>Number(state.days[k])>0).sort();
  const activeDays = keys.length;
  const record = keys.reduce((m,k)=>Math.max(m,Number(state.days[k])||0),0);
  const average = activeDays ? Math.round(sum/activeDays) : 0;
  function streakCount(){
    let n=0, d=dateFromKey(todayKey());
    while(true){
      const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      if(Number(state.days[k]||0)<=0) break;
      n++; d.setDate(d.getDate()-1);
    }
    return n;
  }
  function render(){
    const t=today(), goal=Math.max(1,Number(state.goal)||100), pct=Math.min(100,Math.round(t/goal*100));
    $('todayTotal').textContent=t.toLocaleString('pl-PL');
    $('goalPercent').textContent=pct+'%';
    $('progressFill').style.width=pct+'%';
    $('goalCaption').textContent=`${t.toLocaleString('pl-PL')} / ${goal.toLocaleString('pl-PL')}`;
    $('allTime').textContent=sum.toLocaleString('pl-PL');
    $('average').textContent=average.toLocaleString('pl-PL');
    $('record').textContent=record.toLocaleString('pl-PL');
    $('streak').textContent=streakCount();
    $('todayLabel').textContent=new Date().toLocaleDateString('pl-PL',{weekday:'long',day:'numeric',month:'long'}).toUpperCase();
    renderChart(); renderHistory();
  }
  function renderChart(){
    const wrap=$('weekChart'); wrap.innerHTML='';
    const now=dateFromKey(todayKey()), days=[];
    for(let i=6;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);days.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);}
    const max=Math.max(1,...days.map(k=>Number(state.days[k]||0)));
    days.forEach(k=>{
      const v=Number(state.days[k]||0), col=document.createElement('div');col.className='chart-col';
      const value=document.createElement('span');value.className='chart-value';value.textContent=v||'–';
      const track=document.createElement('div');track.className='bar-track';
      const bar=document.createElement('div');bar.className='bar'+(k===todayKey()?' today':'');bar.style.height=(v?Math.max(7,v/max*75):3)+'px';track.append(bar);
      const day=document.createElement('span');day.className='chart-day';day.textContent=fmtShort(k);
      col.append(value,track,day);wrap.append(col);
    });
  }
  function renderHistory(all=false){
    const list=$('historyList');list.innerHTML='';
    const ordered=keys.slice().reverse(), shown=all?ordered:ordered.slice(0,5);
    if(!shown.length){const empty=document.createElement('div');empty.className='history-row';empty.innerHTML='<span class="history-date">Brak zapisanych treningów</span><span class="history-count">—</span>';list.append(empty);}
    shown.forEach(k=>{
      const row=document.createElement('div');row.className='history-row';
      const date=document.createElement('span');date.className='history-date';date.textContent=k===todayKey()?'Dzisiaj':fmtDate(k);
      const count=document.createElement('strong');count.className='history-count';count.textContent=Number(state.days[k]).toLocaleString('pl-PL');
      const unit=document.createElement('span');unit.textContent='pompek';count.append(unit);row.append(date,count);
      if(k===todayKey()){
        const edit=document.createElement('button');edit.type='button';edit.textContent='Edytuj';edit.style.cssText='border:0;background:none;color:#b7f36b;font-size:10px;margin-left:8px';edit.addEventListener('click',()=>{const v=prompt('Ustaw dzisiejszą łączną liczbę pompek:',String(today()));if(v===null)return;const n=Number(v);if(Number.isInteger(n)&&n>=0&&n<=100000){state.days[k]=n;save();render();}});row.append(edit);
      }
      list.append(row);
    });
    $('showAllBtn').textContent=all?'Pokaż mniej ↑':'Pokaż pełną historię →';
    $('showAllBtn').dataset.expanded=all?'1':'0';
  }
  $('entryForm').addEventListener('submit',e=>{
    e.preventDefault();const input=$('pushupInput'), n=Number(input.value);
    if(!Number.isInteger(n)||n<1||n>10000){$('formMessage').textContent='Wpisz liczbę od 1 do 10 000.';return;}
    state.days[todayKey()]=today()+n;save();input.value='';$('formMessage').textContent=`Dodano ${n} pompek. Świetna robota!`;render();
  });
  document.querySelectorAll('[data-value]').forEach(btn=>btn.addEventListener('click',()=>{$('pushupInput').value=btn.dataset.value;$('pushupInput').focus();}));
  $('showAllBtn').addEventListener('click',()=>renderHistory($('showAllBtn').dataset.expanded!=='1'));
  $('settingsBtn').addEventListener('click',()=>{$('goalInput').value=state.goal;$('settingsDialog').showModal();});
  $('settingsForm').addEventListener('submit',e=>{
    if(e.submitter && e.submitter.value==='save'){const n=Number($('goalInput').value);if(!Number.isInteger(n)||n<1||n>10000){e.preventDefault();return;}state.goal=n;save();render();}
  });
  $('exportBtn').addEventListener('click',()=>{
    const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),...state},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='pushup-historia.json';a.click();URL.revokeObjectURL(url);
  });
  if('serviceWorker' in navigator && location.protocol!=='file:') window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}));
  render();
})();