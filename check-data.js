const data = require('./data.json');

console.log('=== Event Sailors ===');
data.eventSailors.forEach(es => {
    const sailor = data.sailors.find(s => s.id === es.sailorId);
    console.log(`EventID: ${es.eventId}, SailorID: ${es.sailorId}, Division: ${es.division}, Sailor: ${sailor ? sailor.name : 'Unknown'}`);
});

console.log('\n=== Races ===');
data.races.forEach(r => {
    console.log(`RaceID: ${r.id}, EventID: ${r.eventId}, Division: ${r.division}, RaceNumber: ${r.raceNumber}`);
});

console.log('\n=== Results (first 10) ===');
data.results.slice(0, 10).forEach(res => {
    const sailor = data.sailors.find(s => s.id === res.sailorId);
    const race = data.races.find(r => r.id === res.raceId);
    console.log(`RaceID: ${res.raceId}, Division: ${race ? race.division : '?'}, Sailor: ${sailor ? sailor.name : 'Unknown'}, Position: ${res.position}, Code: ${res.code}`);
});
