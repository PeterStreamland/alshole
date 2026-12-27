// Interruptions from the outside world. [from world, to world, who, what they say]
// World numbers: 0 kitchen ... 9 London, 10 Grand Canyon, 11 space, 12 Milky Way, 13 universe.
// Shown as a TV bulletin (tv), radio (radio), or somebody's post online (post).
export const NEWS = [
[4,13,'tv','NEWS AT HEN','Police are looking for a caped capybara on a hoover. They do not want to speak to him. They\'d just like to look.'],
[3,9,'post','Hoover Repairs, Corby','He was in again. Same hoover. Same "problem". I\'ve told him we don\'t do that kind of service'],
[5,13,'radio','GASH FM','A listener writes: "I was counted by a stranger in a cape. I feel strangely valued."'],
// ---- she's at home, it's a local story ----
[0,3,'tv','NEWS AT HEN','Local woman seen putting "loads" in hole. Neighbours describe her as "always hungry".'],
[0,3,'tv','NEWS AT HEN','We go live to {al}\'s kitchen, where she is, and I\'m reading this as written, "cramming so much in her hole".'],
[0,3,'post','Neighbourhood Watch Group','Did anyone else hear that slurping about 9pm? Sounded like a cow leaving a bog. Hope everyone is ok'],
[0,3,'post','Neighbourhood Watch Group','Not being funny but I had a wheelbarrow this morning'],
[0,4,'radio','GASH FM','That was Meat Loaf. And this just in, {al}\'s had the meat loaf.'],
[0,3,'post','Parish Newsletter','LOST: one shed. LOST: one hot tub. LOST: the will to live. Contact Clive.'],
[0,4,'tv','ANTIQUES ROADSHOW-ISH','It\'s Victorian, it\'s very wide, and I\'m afraid there\'s considerable wear to the rim.'],
[0,3,'tv','NEWS AT HEN','Police have ruled out foxes.'],
[1,4,'radio','GARDENERS\' QUESTION TIME','My question is about a large hole that has appeared near my borders. It winked at me.'],
[1,4,'post','Trading Post','WANTED: garden furniture. Ours has been swallowed. No time wasters. No holes.'],
[2,5,'post','Pub Review, one star','Went for a quiet pint. Pub was eaten. Crisps were nice.'],
[2,5,'tv','CRIMEWATCH ADJACENT','Police want to speak to a hole, approximately five foot four, answers to {al}. Do not approach. Do not lean over.'],
[3,5,'radio','CONSUMER HOUR','B & Screw are recalling everything. Because it\'s in {al}.'],
[0,13,'tv','THE WEATHER','A strong draught moving in from the direction of {al}. Hold on to your hats. She wants the hats.'],
[0,13,'radio','THE SHIPPING FORECAST','Dogger, Fisher, German Bight. {al}: gaping. Southwesterly. Moist. Losing her identity.'],
[0,13,'radio','THE SHIPPING FORECAST','Humber, Thames: rough. {al}: rougher. Visibility: right up there. Good.'],
// ---- it's a national story ----
[4,8,'tv','NEWS AT HEN','BREAKING: Council insists hole is "on the list" and will be filled "by March".'],
[4,8,'tv','LIVE FROM THE RIM','Fiona Ditch here at the edge. I can see a bus down there. I can see... my car. That\'s my car.'],
[4,8,'tv','LIVE FROM THE RIM','They told me not to lean in, Huw, but it\'s just so ROOMY.'],
[4,9,'radio','TRAFFIC AND TRAVEL','Long delays on the A52, because there isn\'t one any more. {al} had it.'],
[4,9,'radio','TRAFFIC AND TRAVEL','Avoid the High Street. Avoid the ring road. Avoid {al}\'s ring entirely.'],
[4,8,'post','FixMyStreet Report #4471','Pothole has swallowed my van. Pothole then burped. Pothole called me "a snack".'],
[4,9,'tv','PRIME MINISTER\'S QUESTIONS','"Will the Prime Minister admit he has lost control of {al}\'s hole?" "ORDER! ORDER!" "She\'s HAD the order, Mr Speaker."'],
[5,9,'tv','BUSINESS NEWS','Shares in butter up four hundred percent. Analysts blame one woman.'],
[5,9,'tv','THE SAUCEPAN CHANNEL','Only three left at this price! Two. One. She\'s eaten the studio.'],
[5,9,'post','TripAdvice review','Fell in. Spacious, warm, bit echoey. Another couple were already down there. They\'d put up curtains. 4/5'],
[6,9,'radio','COASTGUARD CHANNEL 16','Mayday, mayday. We are being pulled towards something. It smells of Prosecco.'],
[6,9,'tv','NEWS AT HEN','Skegness has been swallowed. House prices are expected to rise.'],
[7,9,'post','Women\'s Institute minutes','Item 4: {al} has eaten the cakes, the table and the marquee. Item 5: Is she free for Tuesdays?'],
[7,9,'radio','THOUGHT FOR THE DAY','I am reminded of Jonah, and the whale. Except Jonah came out.'],
[8,10,'tv','NEWS AT HEN','Construction workers refuse to enter hole. "I\'ve got a wife," said one. "She\'s warned me about this one."'],
[8,10,'tv','GRAND BUILDS','Kevin walks slowly round the rim. "Will it ever be finished? Will it ever be FULL?"'],
[9,10,'tv','NEWS AT HEN','Big Ben has gone in. Witnesses say it struck one, and then she struck back.'],
[9,10,'tv','PALACE STATEMENT','One is aware of the hole. One is staying at Balmoral. One has seen the size of it.'],
[9,11,'tv','PUNDIT CORNER','What you\'ve got to say is, she\'s got great hole movement, she takes it early, and there\'s NOTHING the lads can do.'],
// ---- the world has noticed ----
[10,11,'tv','NEWS AT HEN','The Grand Canyon has issued a statement. It just says "fair play".'],
[10,11,'tv','ARIZONA EYEWITNESS','She\'s wider, Chuck. She\'s wider and she\'s DUSTIER. I took my hat off. She ate the hat.'],
[10,11,'post','U.S. Park Rangers','Visitors are reminded that the canyon is CLOSED due to being inside another canyon.'],
[10,12,'tv','UNITED NATIONS','A motion to plug the hole was passed 192 to 1. France said to leave her alone, she is having a nice time.'],
[10,12,'radio','THE ARCHERS OF SORTS','"Ooh, David. The cows are gone." "Where?" "Up {al}."'],
[10,11,'tv','NATURE DOCUMENTARY','And here she is. Magnificent. She has not blinked in forty minutes. The buffalo never stood a chance.'],
// ---- space ----
[11,12,'radio','MISSION CONTROL','Houston, we have a problem. Houston? She\'s got Houston.'],
[11,12,'tv','NASA PRESS CONFERENCE','It is not an asteroid. I repeat, it is not an asteroid. It is a woman with an iPad.'],
[11,12,'tv','NASA PRESS CONFERENCE','We\'ve modelled every scenario. In all of them she says "one more go" and we die.'],
[11,12,'post','The Moon','so nobody was going to warn me'],
[11,12,'radio','THE SHIPPING FORECAST','Mars, Venus, Uranus: all gone. {al}: still peckish. Good night, sailors.'],
[11,13,'post','Alien, first time poster','We came in peace. We went in pieces. Do not visit Earth. Do not visit {al}.'],
[11,12,'tv','THE WEATHER','No sun today. She\'s had it. Wrap up warm.'],
[11,13,'tv','NEWS AT HEN','I\'m being told Scotland is fine. No. No, I\'m being told Scotland is not fine.'],
[11,13,'post','Flat Earth Society','We would like to apologise. It was round. We saw it go in.'],
// ---- galaxies ----
[12,13,'tv','NEWS AT HEN','Good evening. There is no evening. She has eaten the evening.'],
[12,13,'tv','LIVE FROM THE RIM','I\'ve been falling for six days, Huw. I\'ve met a nice man. He used to be a crane driver. We\'re engaged.'],
[12,13,'radio','INTERGALACTIC COUNCIL','She takes solar systems like Tic Tacs. The council has voted to hide.'],
[12,13,'tv','THE STEPHEN WHO LECTURE','I theorised that nothing could be denser than a black hole. Then she asked what a semicolon was, mid-swallow.'],
[12,13,'post','A Black Hole','im 13 billion years old and i have never felt so tight'],
[12,13,'tv','THE FINAL PUNDIT','She\'s taken the Milky Way on her chest, turned, and OH I SAY.'],
[12,13,'post','{him}','is she eating GALAXIES now. does this mean shes not coming to bed'],
// ---- the end ----
[13,13,'tv','NEWS AT HEN','This is our final broadcast. We asked {al} for comment. She said "is there any more?"'],
[13,13,'radio','GOD, ON LINE 2','I made that in six days. SIX DAYS, {al}. You\'ve had it in one sitting.'],
[13,13,'post','Everyone','HELP'],
[13,13,'radio','THE SHIPPING FORECAST','Everywhere: {al}. Everywhen: {al}. Outlook: {al}. That concludes everything.'],
[13,13,'tv','THE WEATHER','Tomorrow: there isn\'t one.'],
[13,13,'post','{simon} and {ted}','We don\'t care about the universe. It is five past six. DINNER.'],
];

// Shown when she swallows the universe for the first time (and every time after).
export const ENDING = [
"It's in.","All of it.","Every star. Every sock. Every man who ever said 'calm down'.","The universe took thirteen billion years to get that big.","{al} did it on the sofa. In her big dressing gown.","There is nothing left now.","No light. No time. No Mondays.","Just one hole.","Huge. Dark. A little bit dusty.","...","And from somewhere deep, deep inside it...","a very small voice:","'has anyone seen the scissors'",
];
export const CREDITS = [["AL'S HOLE","the motion picture event"],["Starring","{al}, as The Hole"],["Also starring","{him}, as Not Tonight"],["Introducing","{simon} and {ted}, as Themselves, Unwillingly"],["Hole wrangler","Gavin"],["Butter supplied by","the North Atlantic Dairy Reserve"],["Rim maintenance","Pole to pole"],["Stunt hole","Debbie From Darts"],["Stocktaking by","Count Cappy, ACCA"],["Tap water kept hot by","Dolores, 400 watts"],["Best boy","{ted}. {simon} is furious"],["Legal advice","Don't"],["No sheds were harmed","That's a lie. All of them were"],["Special thanks","to the Grand Canyon, for being such a good sport"],["","And if you're reading this, {al}:"],["","your hole is the only one he's ever wanted to be in the same room as."],["","Now go to bed. Or go again. It gets ruder."]];
