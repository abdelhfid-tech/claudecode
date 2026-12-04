const adhan = require('adhan');
const coords = new adhan.Coordinates(48.8566, 2.3522);
for (const [label, params] of [['MWL 18/17', adhan.CalculationMethod.MuslimWorldLeague()], ['France 12/12', (()=>{const p=adhan.CalculationMethod.Other(); p.fajrAngle=12; p.ishaAngle=12; return p})()]]) {
  for (const d of [new Date(2027,1,8), new Date(2027,1,19), new Date(2027,2,9)]) {
    const pt = new adhan.PrayerTimes(coords, d, params);
    const f = (x)=>x.toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'});
    console.log(label, d.toDateString(), 'Fajr',f(pt.fajr),'Lever',f(pt.sunrise),'Dhuhr',f(pt.dhuhr),'Asr',f(pt.asr),'Maghrib',f(pt.maghrib),'Isha',f(pt.isha));
  }
}
