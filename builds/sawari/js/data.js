// All theme content lives here: change this file to change the game's voice.
// Fonts: signs are [big text, small text, background, text colour, accent colour]
const R = '#c62828', Y = '#ffd21f', B = '#0d47a1', G = '#1b5e20', P = '#ad1457', W = '#ffffff', K = '#212121', O = '#ef6c00', V = '#5e35b1', T = '#00695c', C = '#fff3d6';
export const SIGNS = {
  chandni: [
    ['जलेबी जंक्शन', 'Jalebi Junction · Garam Garam', R, Y, C], ['घूंघट एक्सप्रेस', 'Ghoonghat Express Sarees', P, W, Y], ['मिर्ची सेठ मसाले', 'Mirchi Seth Masale · Since Kal', Y, R, R],
    ['चाचा चश्मेवाले', 'Chacha Chashmewale', B, W, Y], ['लहंगा ले लो', 'Lehenga Le Lo · Last Price', V, Y, W], ['पराँठा पार्लियामेंट', 'Parantha Parliament', G, W, Y],
    ['बिजली बाबू लाइट्स', 'Bijli Babu Lights', K, Y, Y], ['रसगुल्ला राजा', '& Nephews · Meetha Bolo', W, R, R], ['किताब कबाड़ी', 'Naya Jaisa Purani Kitaab Ghar', T, C, Y],
    ['चाँदी ससुराल', 'Silver Sasural', '#eceff1', B, B], ['ताला खुला चाबी वाले', 'Taala Khula', O, W, K], ['शादी मुबारक कार्ड', 'Spelling Ki Guarantee Nahi', Y, P, P]],
  metro: [
    ['TOPPER BANAO', 'Classes · 110% Selection*', B, Y, W], ['पंक्चर पंडित', 'Puncture Pandit · 24x7 Sorta', R, W, Y], ['MOMO MAFIA', 'Steam · Fry · Extra Chutney', K, '#ff5252', Y],
    ['DR. MOBILE', 'Hospital · Screen ICU', '#00838f', W, W], ['नल कमल सैनिटरी', 'Nal Kamal Sanitary', W, B, B], ['BICEPS BHAWAN', 'Gym · Kal Se Pakka', K, Y, R],
    ['ENGLISH VINGLISH', 'Speaking Point', Y, B, B], ['चाय पे चार्जर', 'Chai Pe Charger', G, Y, W], ['टायर ताऊ', 'Tyre Tau', O, K, K],
    ['PILLAR WALE', 'छोले भटूरे', R, Y, C], ['बैंड बाजा बैंक्वेट', 'Band Baaja Banquet', P, Y, Y], ['XEROX SAMRAT', 'Do Minute Copy, Bees Minute Line', V, W, Y]],
  fog: [
    ['कोहरा चाय कॉर्नर', 'Kohra Chai Corner', B, W, Y], ['रज़ाई राज्य', 'Razai Rajya', R, C, C], ['ठंड रख डेयरी', 'Thand Rakh Dairy', W, B, B],
    ['गरम अंडा अड्डा', 'Garam Anda Adda', Y, R, R], ['MONKEY CAP', 'Emporium', G, Y, W], ['मूँगफली महल', 'Moongfali Mahal', O, W, K],
    ['अदरक वाली अदालत', 'Adrak Wali Adalat', T, C, Y], ['HEATER HOSPITAL', 'Rod Badli Jaati Hai', K, '#ff7043', '#ff7043'], ['गजक गली', 'Gajak Gully', P, Y, C],
    ['नहाना मना है', 'Geyser Repair', '#0277bd', W, W], ['DHUNDH DHABA', 'Dikhe Toh Ruko', V, W, Y]],
};
export const PLACES = {
  chandni: ['Paranthe wali gali', 'Fatehpuri', 'Lal Qila', 'Town Hall', 'Dariba', 'Ballimaran', 'Khari Baoli', 'Nai Sarak'],
  metro: ['Metro gate', 'Pillar 626', 'Coaching centre', 'Uttam Nagar', 'Sector 10', 'Bus stand', 'Laxmi Nagar', 'Pitampura'],
  fog: ['School gate', 'Doodh booth', 'Colony gate', 'India Gate', 'Sabzi mandi', 'Railway station', 'Park wali gali', 'Office'],
};
export const PASSENGERS = [
  { id: 'sabzi_aunty', name: 'Sabzi Thaila Aunty', patience: 3, gen: 2, lines: ['Itne mein toh do kilo matar aate!', 'Thaila dekhna, tamatar neeche hain!', 'Dhaniya free milta hai, kiraya kam karo.'] },
  { id: 'school_kid', name: 'School Bachcha', patience: 4, gen: 1, lines: ['Bhaiya, us bus se race lagao!', 'Homework rickshaw mein kar lun?', 'Ek baar horn main bajaun? Please!'] },
  { id: 'office_goer', name: 'Office Wale Sir', patience: 1, gen: 4, lines: ['Haan sir, bas gate pe hi hoon!', 'Bhaiya, deadline hai, please jaldi!', 'Camera off hai, network issue bol dunga.'] },
  { id: 'shaadi_shopper', name: 'Shaadi Shopper', patience: 2, gen: 4, lines: ['Saat bag the, chhe kaise ho gaye?', 'Lehenga udna nahi chahiye, bhaiya!', 'Kal haldi hai, aaj haldi hi nahi li!'] },
  { id: 'college_student', name: 'College Student', patience: 3, gen: 2, lines: ['Bro, attendance ka scene hai, bhagao!', 'Teen log split karenge, UPI chalega?', 'Yaar, pehle momos ke liye rok do.'] },
  { id: 'retired_uncle', name: 'Retired Uncle Ji', patience: 4, gen: 3, lines: ['Hamare zamane mein ye road khaali thi.', 'Beta, dheere chalo, pahunchna zaroori hai.', 'Left lo, main raasta jaanta hoon!'] },
  { id: 'tourist', name: 'Camera Wale Tourist', patience: 5, gen: 5, lines: ['Bhaiya, ek photo! Bahut sundar!', 'Kripya, paranthe wali gali kidhar hai?', 'Ye jaam bhi heritage hai kya?'] },
  { id: 'dukaandaar', name: 'Dukaandaar Ji', patience: 2, gen: 3, lines: ['Maal sambhal ke, kaanch ka hai!', 'Shutter kholna hai, grahak khade honge.', 'Hisaab saaf rakho, dosti pakki rahegi.'] },
  { id: 'metro_catcher', name: 'Metro Pakadne Wali', patience: 1, gen: 5, lines: ['Teen minute! Sirf teen minute!', 'Card haath mein hai, bas gate tak!', 'Ye wali chhooti toh gaya din!'] },
  { id: 'foodie', name: 'Khaane Ka Shaukeen', patience: 4, gen: 4, lines: ['Jalebi wale se left, kulfi wale se right.', 'Khushbu aayi? Bas yahin dheere karo!', 'Kiraya le lo, ek kachori bhi lo!'] },
];
export const L = {
  hawker: ['Aa jao aa jao, metro metro metro!', 'Ek sawari, bas ek sawari!', 'Chalo ji, baithte hi nikalenge!', 'Haan ji, kahan jaana hai?', 'Aage ki seat khaali hai, aa jao!', 'Thoda khisak jao, ek aur aayega!', 'Paidal kyun ja rahe ho? Baitho!', 'Bas nikal hi rahe hain, jaldi aao!', 'Saamaan bhi aa jayega, tension mat lo!'],
  offer: ['Bhaiya, {place} chaloge? {fare} dunga.', '{place} jaana hai, {fare} theek hai?', 'Bhaiya {place}, {fare} rupaye, jaldi hai!', '{fare} mein {place} chhod doge?', '{place} tak, {fare} final.', '{place}? Paas hi toh hai, {fare} lo.', 'Bhaiya sahi bolo, {place} ke {fare}?', '{place} chalo na, {fare} pakka.', '{place} pahuncha do, {fare} chhutta hai.'],
  counter: ['{counter} lagenge ji, jaam dekho aage.', 'Itne mein nahi hoga, {counter} de dena.', '{counter} de do, seedha gate pe utaarunga.', 'Boni ka time hai, {counter} kar do.', 'Rasta khuda pada hai, {counter} lagega.', 'Wapsi khaali aana padega, {counter} do.', 'Charging bhi mehngi hai ji, {counter}.', '{counter} mein AC free, hawa wala!'],
  deal: ['Achha chalo, {counter} le lena.', 'Theek hai, par jaldi chalana.', 'Chalo yaar, waise hi late hoon.', 'Haan haan theek hai, chalo ab.', 'Mehnga hai, par chalo.', 'Itna mol tol! Chalo, baith gaye.', 'Okay, UPI chalega na?'],
  half: ['Na aapka na mera, {counter}. Done?', 'Beech ka rasta: {counter}. Chalo.', 'Achha {counter}, ab bahas nahi.'],
  walk: ['Rehne do, peeche wala le jayega.', 'Itne mein toh cab aa jayegi!', 'Nahi bhaiya, zyada bol rahe ho.', 'Kiraya bola hai ya EMI?', 'Rickshaw chahiye tha, khareedna nahi tha.', 'Itne mein toh chole bhature aa jayenge!'],
  refuse: ['Nahi ji, udhar nahi jaunga.', 'Itne mein nahi padta, doosra dekh lo.', 'Battery kam hai, maaf karna.', 'Udhar jaam hai, shaam ho jayegi.', 'Abhi nahi ji, mamu peeche hai!', 'Itne mein bas horn suna sakta hoon.'],
  chat: ['Bhaiya, thoda tez chala lo.', 'Bhaiya, thoda aaram se!', 'Aaj jaam kuch zyada nahi hai?', 'Shortcut pata hai na aapko?', 'Gaana achha hai, awaaz badha do.', 'Haan hello, bas paanch minute mein pahunchi!', 'Hello? Network nahi aa raha, rickshaw mein hoon!', 'Ye road phir se khod di?', 'Chhutta hoga na aapke paas?', 'Ye sab gaadiyan jaa kahan rahi hain?', 'Jhatka laga toh parantha upar aa jayega!', 'Bas bas, dekh ke, aage gaadi hai!', 'Ye rickshaw hai ya jhoola?', 'Wahan se right tha shayad... shayad.', 'Peeche siti kaun baja raha hai?', 'Police aapke peeche hai kya, bhaiya?', 'Main live location bhej raha hoon ghar pe.'],
  happy: ['Wah bhaiya, time se pahuncha diya!', 'Bas yahin, ekdum sahi jagah!', 'Mazaa aa gaya, rakh lo chhutta!', 'Kya driving hai, ekdum makkhan!', 'Itni jaldi? Main toh taiyar bhi nahi!', 'Paanch star, seedha dil se!', 'Jaam ko bhi jaam kar diya aapne!', 'Chai pakki rahi aapki!'],
  missed: ['Arre roko! Mera stop nikal gaya!', 'Bhaiya, yahin utarna tha mujhe!', 'Kahan le ja rahe ho? Peeche tha!', 'Ab wapas paidal jaun kya?', 'Mera ghar haath hila raha tha peeche!', 'Rokna bhool gaye ya brake?', 'Delhi darshan nahi karna tha bhaiya!'],
  stop: ['Bas bas, yahin rok do!', 'Arre roko roko, {side} mein!', 'Bhaiya yahin utaar do!', 'Oho, yahin utarna hai! {side} mein!', 'Roko! {side} side, jaldi!', 'Bas yahin, {side} mein laga do!'],
  again: ['Arre peeche reh gaya! Achha, aage rok dena.', 'Nikal gaye! Chalo aage utaar do.', 'Bola tha na roko! Agle mod pe pakka.'],
  missedPick: ['Arre bhaiya, main yahan hoon!', 'Bula ke chale gaye? Waah!', 'Theek hai, doosra dekh lete hain.'],
  crash: {
    cow: ['Gaay ka right of way hai!', 'Wo nahi hategi, tu hi hat jaata!', 'Sadak unki, hum toh mehmaan hain.', 'Horn se nahi, izzat se nikalte hain!'],
    pothole: ['Gaddha nahi, underground parking hai!', 'Sadak mein gaddha ya gaddhe mein sadak?', 'Rickshaw gaya, suspension bhi gaya!'],
    car: ['Nayi gaadi thi bhai! Plastic bhi nahi utri!', 'Bumper hai, doorbell nahi!', 'Dent dekh! Ab ghar pe kya bolunga?'],
    bike: ['Oye! Dekh ke bhai, dekh ke!', 'Mirror sajawat ke liye hai kya?', 'Mera momo gir gaya, yaar!'],
    bus: ['Itni badi bus bhi nahi dikhi?', 'Bus pakadni thi, takkar nahi maarni thi!', 'Agla stop: mechanic ki dukaan!'],
    barricade: ['Barricade tha, finish line nahi!', 'Peela rang dikha nahi kya?', 'Kaam chalu hai, rickshaw band hai!'],
    cart: ['Arre mere tamatar! Chutney bana di!', 'Aloo gin ke wapas karna!', 'Thela hai bhaiya, speed breaker nahi!'],
    wires: ['Bijli wale bhi pareshan, ab tu bhi!', 'Taar hai bhai, jhoola nahi!', 'Current laga? Bas horn mein tha.'],
    baraat: ['Doolha tera nahi tha bhai!', 'Bina card ke shaadi mein ghus gaye?', 'Naagin dance ke beech mein takkar!'],
    generic: ['Ho gaya kalyan!', 'Dhyan kahan tha, bhai?', 'Chalo utro sab, dhakka lagao!', 'Koi na, Dilli hai, phir se chalo!'],
  },
  near: ['Baal baal bache!', 'Kya cut maara hai!', 'Paint chhoo ke nikal gaya!', 'Ek inch se bacha hai!', 'Makkhan! Ekdum makkhan!', 'Patli gali se nikal gaya!', 'Dil haath mein aa gaya!', 'Side de bhai, side de!'],
  chase: ['Oye rickshaw! Side mein lagao!', 'Ruk ja! Challan toh leta ja!', 'Kaagaz dikhao, kaagaz!', 'No parking mein sawari bithayi hai!', 'Bhaag kahan raha hai?', 'Control, ek rickshaw ud raha hai!', 'Seeti sunai nahi de rahi kya?', 'Ruk ja bhai, meri chai thandi ho gayi!', 'Photo kheench li hai, smile kar!', 'Agle chowk pe milta hoon!'],
  caught: ['Haan ji, bahut shauk hai race ka?', 'Aaram se, pehle pen dhoondhne do.', 'Sign yahan, gyaan muft mein.', 'Saans le lo, phir challan lo.', 'Aa gaye na? Ye lo raseed.', 'Rickshaw side mein, bahane andar.'],
  escape: ['Mamu peeche, hum aage!', 'Patli gali zindabad!', 'Challan phir kabhi, sir ji!', 'Aaj toh nikal gaye, ustaad!'],
  overload: ['Sawari zyada! Police ki nazar hai!', 'Khisak jao, khisak jao!'],
  fog: ['Kohra hai ya kisi ne doodh giraya?', 'Aage kuch dikh raha hai kya?', 'Fog light jalao bhaiya, dheere chalo!', 'Dilli gayab, bas chai dikh rahi hai!', 'Aage wali laal light follow karo!', 'Razai chhod ke kaun nikalta hai?'],
  bank: ['Paisa galle mein, tension bahar!', 'QR scan, dil done!'],
  shield: ['Nimbu mirchi ON! Buri nazar OFF!'],
  chai: ['Adrak wali chai! Full speed!'],
  disco: ['FULL VOLUME! Gaana badha do!'],
};
export const AREAS = {
  chandni: { name: 'Chandni Chowk', hi: 'चाँदनी चौक', zones: ['boulevard', 'sweets', 'sari', 'spice', 'wires'], zn: ['Main road', 'Halwai line', 'Sari bazaar', 'Masala mandi', 'Bijli gali'] },
  metro: { name: 'Metro Pillar Road', hi: 'मेट्रो पिलर रोड', zones: ['coaching', 'station', 'broken', 'sector', 'market'], zn: ['Coaching hub', 'Metro station', 'Khudi hui road', 'Sector road', 'Shaam ka bazaar'] },
  fog: { name: 'Kohra Zone', hi: 'सर्दी का कोहरा', zones: ['predawn', 'bonfire', 'flyover', 'colony', 'sunrise'], zn: ['Subah paanch baje', 'Alaav aur chai', 'Flyover', 'School colony', 'Dhoop nikli'] },
};
export const ORDER = ['chandni', 'metro', 'fog'];
export const TRACKS = [
  { file: 'music/01-truck-wali-raat.mp3', name: 'Truck Wali Raat' }, { file: 'music/02-nai-ki-dukaan.mp3', name: 'Nai Ki Dukaan' },
  { file: 'music/03-chaandni-mail.mp3', name: 'Chaandni Mail' }, { file: 'music/04-dhaba-disco.mp3', name: 'Dhaba Disco' }];
