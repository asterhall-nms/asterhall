/* Un pseudo au hasard, à la façon des noms propres du jeu. Repris de Starwright : le générateur du jeu n'est pas lisible dans ses fichiers, celui-ci s'en approche. */
const auHasard=l=>l[Math.floor(Math.random()*l.length)];
const DEBUTS='b d f g h k l m n p r s t v w y z k n r t s sh ch kr tr th st dr gr br'.split(' '),MILIEUX='a a a e e i i o o u u ae ai ei ou ia'.split(' '),FINS=['','','','','n','n','r','s','l','k','m','t','sh','nd','rk'];
const LAIDS=/n[ie]g|fuk|f[au]g|shit|cunt|k[ao]k[ae]|naz|put[aeo]|merd|bit[ec]|slut|gay|gei|jap|porn|sex|anus|an[ou]s|pis|kill|kul|dik|rape|viol|tits|homo|kon$|kunt|hitl/;
function nomInvente(){for(;;){let s=Math.random()<.3?auHasard([...'aeiou']):'';const n=s||Math.random()<.65?2:3;for(let k=0;k<n;k++)s+=auHasard(DEBUTS)+auHasard(MILIEUX)+(k===n-1||Math.random()<.25?auHasard(FINS):'');
 if(s.length>3&&s.length<10&&!/[^aeiou]{4}|[aeiou]{3}/.test(s)&&!LAIDS.test(s))return s[0].toUpperCase()+s.slice(1)}}
