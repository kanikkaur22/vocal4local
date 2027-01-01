// SAMPLE CONTENT. These businesses, people and numbers are invented so you can see the site working.
// Replace each one with a real business as they sign up.
// Offer days: 0 = Sunday ... 6 = Saturday. Times are 24-hour.
const SEED = {
  businesses: [
    {id:"marigold", name:"Marigold Bakery", cat:"Food & drink", owner:"Asha", wall:"#D5AC56", awning:"#242D3E", item:"bread", roof:"step",
     line:"I started with my grandmother's recipe and one borrowed oven.",
     story:"Asha baked for neighbors out of her apartment for four years before signing a lease. The cardamom buns are still made from her grandmother's handwritten card, which hangs behind the register. She's up at 3:30 every morning, which leaves very little time for posting online.",
     hours:"Tue to Sun, 7 am to 3 pm",
     products:[["Cardamom bun","$4","Baked in small batches, usually gone by noon"],["Seeded country loaf","$9","Two-day dough, sliced on request"],["Saffron shortbread","$12","Box of eight, good for gifts"]],
     posts:[["Reel","Watch the 5 am bun shaping"],["Flyer","Loaf club: one fresh loaf every Friday"],["Photo","The recipe card behind the register"]]},
    {id:"spoke", name:"Second Spoke Bikes", cat:"Repair", owner:"Luis", wall:"#5F7F86", awning:"#F7F3ED", item:"wheel", roof:"flat",
     line:"Most bikes people throw away need about twenty minutes of work.",
     story:"Luis rescues bikes headed for the dump, rebuilds them and sells them at prices a student can manage. He'll also show you how to fix your own. He can explain a derailleur to anyone, but says writing a caption about it is much harder.",
     hours:"Wed to Sun, 10 am to 6 pm",
     products:[["Basic tune-up","$45","Brakes, gears, tires and a safety check"],["Rebuilt commuter bike","from $140","Each one comes with a free follow-up tune-up"],["Learn-to-fix hour","$20","Bring your bike and do it together"]],
     posts:[["Before and after","From rust pile to daily rider"],["Flyer","Learn-to-fix hour, Saturdays"],["Tip","Check your brakes in 30 seconds"]]},
    {id:"fern", name:"Fern & Fable", cat:"Shops", owner:"Dee", wall:"#58724F", awning:"#D5AC56", item:"plant", roof:"gable",
     line:"People come in for a book and leave with a fern. I'm fine with that.",
     story:"Dee couldn't choose between opening a bookshop and a plant shop, so she did both. Every plant is named after a character from the shelf nearest to it. The reading chair in the window is free to use for as long as you like.",
     hours:"Daily, 10 am to 7 pm",
     products:[["Used paperbacks","from $3","Trade in two, take one free"],["Potted ferns","from $11","Each comes with a care card and a name"],["Blind date with a book","$7","Wrapped, with three clues on the front"]],
     posts:[["Photo","The window chair in morning light"],["Poll","Name our newest fern"],["Flyer","Trade in two, take one"]]},
    {id:"hemline", name:"Hemline Tailoring", cat:"Services", owner:"Mina", wall:"#A9553F", awning:"#F7F3ED", item:"shirt", roof:"flat",
     line:"A good hem can save a coat you've loved for ten years.",
     story:"Mina learned to sew in her father's shop and opened her own two streets away. She keeps a rack of finished mending in the window because, she says, repaired clothes deserve showing off. Most of her customers found her by word of mouth.",
     hours:"Mon to Fri, 9 am to 5:30 pm",
     products:[["Hemming","from $15","Usually ready in three days"],["Zipper replacement","from $22","Jackets, bags and dresses"],["Visible mending","from $18","Patches and stitching meant to be seen"]],
     posts:[["Before and after","A ten-year-old coat, relined"],["Photo","The mending rack this week"],["Tip","How to measure your own inseam"]]},
    {id:"kettle", name:"Corner Kettle", cat:"Food & drink", owner:"Sam", wall:"#E3C9A0", awning:"#A3452F", item:"kettle", roof:"step",
     line:"I know forty regulars by their tea, and about half of them by name.",
     story:"Sam's tea counter has nine stools and no laptops after noon. The house blend changes with the season, and regulars vote on the next one. Afternoons are the quiet stretch, so that's when Sam likes to try new things.",
     hours:"Mon to Sat, 8 am to 6 pm",
     products:[["House blend pot","$6","Serves two, refills on hot water"],["Mint and lemon cooler","$5","Made with mint from the back step"],["Loose leaf tin","$14","Bring the tin back for $2 off a refill"]],
     posts:[["Poll","Vote on the spring blend"],["Reel","A pot of tea, start to finish"],["Flyer","Quiet hours, two for one"]]},
    {id:"kiln", name:"Kiln Street Clay", cat:"Makers", owner:"Jo", wall:"#7A4F5D", awning:"#D5AC56", item:"vase", roof:"gable",
     line:"Your first bowl will be wobbly. Keep it. You'll want it later.",
     story:"Jo fires pots for the whole neighborhood in a kiln bought secondhand from a closing school. Shelves up front sell work by local potters, and the wheels in back are open to beginners. Jo keeps the wobbly first bowls people leave behind on a special shelf.",
     hours:"Thu to Mon, 11 am to 8 pm",
     products:[["First-timer class","$35","Two hours, clay and firing included"],["Stoneware mugs","$24","Made by four local potters"],["Kiln firing","from $8","Drop off by Sunday, pick up Thursday"]],
     posts:[["Photo","The shelf of wobbly first bowls"],["Reel","Opening the kiln"],["Flyer","First-timer class, Friday nights"]]}
  ],
  offers: [
    {id:"o1", biz:"kettle", title:"Two pots for one", detail:"Bring someone along during the quiet afternoon stretch.", days:[1,2,3,4], start:"14:00", end:"16:30"},
    {id:"o2", biz:"marigold", title:"Half-price last hour", detail:"Whatever is left on the shelf is half off until closing.", days:[0,2,3,4,5,6], start:"14:00", end:"15:00"},
    {id:"o3", biz:"spoke", title:"$10 off a tune-up", detail:"Midweek only, no appointment needed.", days:[3,4], start:"10:00", end:"13:00"},
    {id:"o4", biz:"fern", title:"Free book with any plant", detail:"Pick any used paperback under $5.", days:[1,2], start:"17:00", end:"19:00"}
  ],
  requests: [
    {id:"r1", biz:"marigold", title:"Photograph the morning bake", skill:"Photography", time:"About 2 hours", body:"Ten or so good photos of the buns and loaves for our profile. Phone cameras are fine. You'll be paid in pastries and a thank-you on our page."},
    {id:"r2", biz:"spoke", title:"Write captions for 6 repair photos", skill:"Writing", time:"About 1 hour", body:"I have before-and-after shots but never know what to say. Plain and friendly is perfect. You can do this from home."},
    {id:"r3", biz:"kiln", title:"Design a flyer for the beginner class", skill:"Design", time:"About 3 hours", body:"One page we can print and also post online. We want it to feel welcoming to someone who has never touched clay."},
    {id:"r4", biz:"hemline", title:"Help me set up a simple price sheet", skill:"Finance", time:"About 2 hours", body:"I price by habit. I'd like someone to sit down with me, work out my real costs and put it in a spreadsheet I can update."},
    {id:"r5", biz:"kettle", title:"Plan a month of quiet-hour posts", skill:"Social media", time:"About 3 hours", body:"Four weeks, two posts a week. We'll try photos one week and short videos the next, then compare what brought people in."},
    {id:"r6", biz:"fern", title:"Hand out bookmarks at the Saturday market", skill:"In person", time:"About 1 hour", body:"No experience needed. We'll give you a stack, you chat with people walking by."}
  ],
  comments: [
    {biz:"marigold", name:"Sample neighbor", stars:5, text:"The seeded loaf makes the best toast. Go before ten if you want a cardamom bun."},
    {biz:"spoke", name:"Sample neighbor", stars:5, text:"Luis showed me how to fix my own brakes instead of charging me for it."},
    {biz:"fern", name:"Sample neighbor", stars:4, text:"Lovely shop, a little cramped on weekends. The window chair is the best seat in town."},
    {biz:"hemline", name:"Sample neighbor", stars:5, text:"My dad's old coat fits me now. I got a bit teary."},
    {biz:"kettle", name:"Sample neighbor", stars:4, text:"Come for the mint cooler. It gets busy before work."},
    {biz:"kiln", name:"Sample neighbor", stars:5, text:"My bowl is very wobbly and I use it every day."}
  ],
  checkins: [
    ["o1",1,"Photos"],["o1",1,"Photos"],["o1",0,"A friend"],["o1",1,"Photos"],["o1",0,"Walked by"],["o1",1,"Flyer"],["o1",1,"The offer"],["o1",0,"A friend"],["o1",1,"Photos"],["o1",0,"Flyer"],["o1",1,"The offer"],["o1",1,"Owner's story"],
    ["o2",0,"Walked by"],["o2",1,"Photos"],["o2",1,"The offer"],["o2",0,"The offer"],["o2",1,"Photos"],
    ["o3",1,"A friend"],["o3",1,"Flyer"],["o3",0,"Walked by"]
  ].map(c=>({offer:c[0],isNew:!!c[1],source:c[2]})),
  posts:[], feedback:[], helps:[], reflections:[], hours:[]
};
const CATS=["Food & drink","Shops","Services","Repair","Makers"];
const SKILLS=["Photography","Social media","Design","Writing","Finance","Strategy","In person"];
const SOURCES=["Photos","The offer","Flyer","A friend","Owner's story","Walked by"];
