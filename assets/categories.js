// The 251 things money goes on, in groups. Words after the colon are other names people search by.
// Stats adds up each group. A name must never change once released: it is stored with every entry.
(function (root) {
  'use strict';

  const LIST = {
    'Food & Chop': `Waakye
Jollof & fried rice
Banku & tilapia
Fufu & soup: omo tuo konkonte
Kenkey & fish: dorkunu
Kelewele & plantain: red red gobe beans
Chichinga & kebab: khebab suya
Breakfast & koko: porridge tea bread egg
Lunch at work
Restaurant: eatery
Fast food: kfc papaye pizza burger
Food delivery: bolt food glovo
Market foodstuff: foodstuffs tomatoes pepper onion
Bread & pastries: bakery cake meat pie
Snacks & biscuits: chips bofrot sweets
Fruit: fruits mango pineapple banana orange
Vegetables: kontomire cabbage carrots
Meat & chicken: beef goat pork butcher cold store
Fish & seafood: salmon koobi momoni crab shrimps
Eggs: crate
Rice & grains: maize millet beans
Gari & flour: cassava
Cooking oil & spices: palm oil salt maggi
Milk & cereal: milo cornflakes`,
    'Drinks & Going Out': `Drinking water: pure water sachet bottled voltic
Soft drinks & juice: minerals coke malt
Tea & coffee: cafe
Sobolo & local drinks: pito palm wine asaana
Beer & cider: club star guinness
Wine & spirits: alcohol akpeteshie gin whisky
Bar & pub: spot chop bar drinks
Club & party entry: gate fee
Date night: date
Shisha & cigarettes: smoking vape`,
    'Transport & Bolt': `Bolt, Uber & Yango: ride
Trotro: troski lorry fare bus fare
Taxi: dropping
Okada & pragya: motor rider tricycle aboboyaa
Bus between cities: stc vip intercity
Dispatch & parcels: delivery rider courier
Parking
Road toll
Truck & cargo: kia haulage moving
Airport ride
Bicycle: bike
Ferry & boat`,
    'Car & Motorbike': `Petrol & diesel: fuel shell goil total star oil filling station
Electric charging: ev charge battery
Car servicing: maintenance
Car repairs: fitter mechanic
Tyres & vulcanizer: tire puncture
Car battery
Spare parts: abossey okai
Engine oil
Car wash: washing bay
Car insurance
Roadworthy & DVLA: registration number plate
Driver's licence: license
Motorbike & e-bike repairs: scooter
Helmet & riding gear
Car loan
Buying a car or motorbike`,
    'Data & Airtime': `Airtime: credit units mtn telecel
Data bundle: internet mb gb
Home internet: broadband fibre
Wi-Fi voucher: wifi hotspot
Mi-Fi & router: modem
SIM card
International calls: calling
Phone plan`,
    'Bills & Rent': `Rent: landlord
Rent advance
ECG light bill: electricity prepaid power nedco current
Ghana Water bill
Water tanker: polytank
Cooking gas: lpg cylinder
Charcoal & firewood: coal pot
Generator fuel
Solar power: inverter panels
Refuse collection: borla zoomlion rubbish
DStv & GOtv: decoder cable
Estate & security fees: watchman
Property rate
Agent fee: agency
Shared compound bills: toilet meter`,
    'Home & Repairs': `Furniture: chair table sofa
Mattress & bedding: bed sheets pillow
Kitchen items: pots pans blender
Fridge & appliances: freezer washing machine iron
Fan & air conditioner: ac
Curtains & carpet
Cleaning supplies: omo soap bleach broom
Laundry & washing: dry cleaning
House help: maid
Plumber: pipe
Electrician: wiring
Carpenter: wood
Mason & building: construction roofing
Painting & decoration
Cement & materials: blocks sand iron rods
Land: plot
Gardening
Pest control: mosquito fumigation
Locks & keys: padlock`,
    'Shopping': `Supermarket: melcom shoprite palace maxmart
Market trip: makola kejetia
Online shopping: jumia tonaton temu
Household goods
Toiletries: toothpaste tissue
Buying a phone: iphone samsung
Phone repairs: screen
Phone accessories: charger earphones power bank
Laptop & computer: pc tablet
TV & sound system: speaker home theatre
Camera`,
    'Clothes & Beauty': `Clothes: shirt dress trousers
Second-hand clothes: fos foes bend down kantamanto
Shoes: sneakers slippers sandals
Kente & cloth: ankara wax print fabric gtp
Tailor & seamstress: sewing
Bags & belts
Watches & jewellery: chain ring jewelry
Underwear & socks: boxers bra
Barber: haircut
Hair salon: hairdresser relaxer
Braids & wigs: weave
Nails & lashes
Make-up: makeup
Skin care: cream shea butter
Perfume: cologne deodorant
Spa & massage`,
    'Health': `Hospital & clinic: doctor consultation
Pharmacy & medicine: drugs tablets
NHIS
Health insurance
Dentist: teeth
Eye clinic & glasses: spectacles
Lab tests & scans: laboratory xray
Pregnancy & antenatal: maternity delivery
Therapy & counselling
Herbal medicine
Vitamins & supplements
Gym & fitness
First aid: plaster
Sanitary pads`,
    'Family & Friends': `Money for parents: mum dad mother father
Money for siblings: brother sister
Money for partner: wife husband girlfriend boyfriend
Extended family: auntie uncle cousin
Chop money: housekeeping
Help for a friend
Lending money: loan to
Birthday gift: present
Wedding gift
Family dues & meetings
Care for the elderly: grandma grandpa
Dash & tips: tip`,
    'Children': `Diapers & wipes: pampers
Baby food & formula: lactogen cerelac
Baby items: cot stroller
Children's clothes: kids
Toys
Daycare & crèche: creche nursery
Nanny: babysitter
Pocket money
Children's party`,
    'School & Learning': `School fees: basic primary jhs
University fees: admission legon knust tuition
Hostel fees: hall
School uniform
Books & stationery: pens textbooks
Exam registration: wassce bece nov dec
Extra classes: tutor lessons
PTA dues
School feeding: canteen
SHS provisions: chop box trunk boarding
Online course: udemy coursera
Training & workshop: seminar
Printing & photocopy
Project & research: thesis
Professional exams: ica acca`,
    'Church & Giving': `Offering: offertory collection
Tithe
Church dues & welfare
Church harvest: fundraising
Mosque & zakat: sadaqah
Charity: donation orphanage
Help for a stranger: beggar alms
Crowdfunding`,
    'Funerals & Ceremonies': `Funeral donation: nsawa
Funeral cloth: black red
Funeral costs: coffin mortuary
Wedding costs: reception
Knocking & bride price: engagement dowry
Outdooring & naming: christening
Festival & homecoming: homowo akwasidae
Party & event costs: canopy chairs dj`,
    'Work & Business': `Stock for resale: goods wholesale
Shop or office rent
Staff wages: salary workers
Freelancer payment: contractor
Business registration: orc
Adverts & marketing: facebook ads boost
Website & domain: hosting
Software & apps: adobe canva filmora
AI tools: chatgpt claude
Video & camera gear: lens light mic
Design & printing: flyers banner
Work tools: equipment
Packaging: rubber bags
Delivery to customers
Market toll
Work travel
Business loan repayment`,
    'Farm & Animals': `Seeds & seedlings
Fertiliser & chemicals: fertilizer weedicide
Farm labour: by day
Farm tools: cutlass hoe
Animal feed: poultry
Vet & animal medicine
Pet food & care: dog cat`,
    'Fun & Subscriptions': `Netflix & streaming: youtube premium showmax prime
Music subscription: spotify apple boomplay audiomack
Cloud storage: icloud google one
Cinema: movie film silverbird
Concert & event ticket: show
Football match: stadium
Sports gear: jersey boots ball
Video games: ps5 playstation gaming
Betting & lottery: bet sportybet lotto
Hobbies`,
    'Travel': `Flight: plane ticket airline
Hotel & guesthouse: airbnb lodge
Visa fees: embassy
Passport
Tour & sightseeing: cape coast trip vacation
Luggage: suitcase`,
    'Savings': `Susu
Savings account
Treasury bills: t-bill tbill
Investments: shares mutual fund
Pension & SSNIT: tier 3
Emergency fund`,
    'Fees & E-Levy': `MoMo charges: elevy e-levy transfer fee
Bank charges: cot card fee
Loan repayment: qwikloan fido
Interest paid
Loan Fees & Interest: loan interest loan fee
Income tax: gra
Fines & penalties: police
Legal & court fees: lawyer affidavit`
  };

  const plain = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '');
  const words = t => plain(t).split(/[^a-z0-9]+/).filter(Boolean);

  const ALL = [];
  Object.entries(LIST).forEach(([group, text]) => text.split('\n').forEach(row => {
    const at = row.indexOf(':');
    const name = (at < 0 ? row : row.slice(0, at)).trim();
    ALL.push({ name, group, own: words(name), more: words(at < 0 ? '' : row.slice(at + 1)) });
  }));
  const GROUPS = Object.keys(LIST);
  const HOME = new Map(ALL.map(c => [c.name, c.group]));
  GROUPS.forEach(g => HOME.set(g, g));

  /** Swaps in the categories you made yourself: [{name, group}]. They are searched, guessed and added up like the rest. */
  function setOwn(list) {
    for (let i = ALL.length - 1; i >= 0; i--) if (ALL[i].yours) { HOME.delete(ALL[i].name); ALL.splice(i, 1); }
    list.forEach(({ name, group }) => { ALL.push({ name, group, own: words(name), more: [], yours: true }); HOME.set(name, group); });
  }

  /** The group a category is added up under. Anything not in the list counts as Other. */
  const groupOf = cat => HOME.get(cat) || 'Other';

  /** Best matches first. Every word typed must start a word in the name, its other names, or its group. */
  function search(text) {
    const typed = words(text);
    if (!typed.length) return [];
    const hits = [];
    ALL.forEach((c, i) => {
      const group = words(c.group);
      let score = 0;
      for (const w of typed) {
        const s = c.own.includes(w) ? 8 : c.more.includes(w) ? 6 : c.own.some(x => x.startsWith(w)) ? 4 : c.more.some(x => x.startsWith(w)) ? 3 : group.some(x => x.startsWith(w)) ? 1 : 0;
        if (!s) return;
        score += s;
      }
      if (c.own[0] === typed[0]) score += 2;
      // "Rent" is a better answer to rent than "Rent advance".
      if (c.own.length === typed.length) score += 1;
      hits.push({ name: c.name, score, i });
    });
    return hits.sort((a, b) => b.score - a.score || a.i - b.i).map(h => h.name);
  }

  /** Guesses from what an entry is called, like "trotro to Circle". Only whole words count. Null when nothing fits. */
  function guess(title) {
    const said = words(title).filter(w => w.length > 2 && !['and', 'for', 'the', 'from', 'with', 'money', 'bill', 'work', 'fee', 'fees', 'costs'].includes(w));
    let best = null, top = 0;
    ALL.forEach(c => {
      const n = said.reduce((sum, w) => sum + (c.own[0] === w ? 5 : c.own.includes(w) ? 3 : c.more.includes(w) ? 3 : 0), 0) + (c.own.length === 1 && said.includes(c.own[0]) ? 1 : 0);
      if (n > top) { top = n; best = c.name; }
    });
    return best;
  }

  const api = { ALL, GROUPS, setOwn, groupOf, search, guess, inGroup: g => ALL.filter(c => c.group === g).map(c => c.name) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SikaCats = api;
})(typeof window !== 'undefined' ? window : globalThis);
