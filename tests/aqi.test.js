// Simple dependency-free tests for the AQI category logic used in index.html.
// Run with: node tests/aqi.test.js
function cat(a){if(a==null)return'—';if(a<=50)return'Good';if(a<=100)return'Moderate';if(a<=150)return'Unhealthy for sensitive groups';if(a<=200)return'Unhealthy';if(a<=300)return'Very unhealthy';return'Hazardous'}
let passed=0,failed=0;
function eq(actual,expected,label){if(actual===expected){passed++;console.log('PASS',label)}else{failed++;console.log('FAIL',label,actual,'!==',expected)}}
eq(cat(0),'Good','0 is Good');
eq(cat(50),'Good','50 is Good');
eq(cat(51),'Moderate','51 is Moderate');
eq(cat(100),'Moderate','100 is Moderate');
eq(cat(150),'Unhealthy for sensitive groups','150 is USG');
eq(cat(200),'Unhealthy','200 is Unhealthy');
eq(cat(300),'Very unhealthy','300 is Very unhealthy');
eq(cat(450),'Hazardous','450 is Hazardous');
eq(cat(null),'—','null is unknown');
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed?1:0);
