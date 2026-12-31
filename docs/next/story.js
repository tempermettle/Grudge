// The story: short scenes, one line at a time. A line is { who, mood, t }, plus any of these:
//   at      where we are, from PLACES (it stays until the next one)
//   on      who's standing there, left then right (it stays too)
//   ask     'saw' stops for the question about the tape
//   sprite  a card drawing to show in the middle
// t can be a function of the school you saw on the tape. A line with nobody speaking is the narrator.
const REPLY = { Kindling: ['wick', 'cross', 'Kindling is my school. I know my people, and I don’t believe any of them did this. I just can’t prove it to you yet.'], Oathbinding: ['vesper', 'sad', 'Oathbinding is my school. I didn’t see one of mine on that tape, but I believe that you did.'] };

export const SCENES = {
  intro: { then: 'basics', last: 'Play the first rune', lines: [
    { at: 'city', on: [], t: 'In this city, magic is real. Nine schools of it share the streets, and they have never liked each other.' },
    { t: 'They kept a truce anyway, because of one person. Moss didn’t belong to any school, and was a friend to all nine.' },
    { at: 'tape', t: 'Three nights ago, Moss was killed on somebody’s front step. A doorbell camera recorded it, and a copy of the tape was sent to every school. Nobody knows whose door it was.' },
    { at: 'hall', on: ['wick', 'vesper'], t: 'You’ve just watched that tape in an old fire hall, with two people who each lead a school.' },
    { who: 'wick', mood: 'sad', t: 'I’m Wick. I lead Kindling, the school of fire magic. Moss was my friend, and I want to know who did this.' },
    { who: 'vesper', mood: 'calm', t: 'I’m Vesper. I lead Oathbinding, and we make promises that can’t be broken. All nine schools have watched this tape, and here’s our problem. Each school saw a different killer.' },
    { who: 'wick', mood: 'cross', t: 'It’s the same tape every time, but the face changes depending on who’s watching. So every school is sure it knows who did it, and they’re all blaming each other.' },
    { at: 'tape', on: [], who: 'vesper', mood: 'calm', t: 'Now you’ve seen it too. Moss is on the left, and the killer is on the right. Which school did your killer come from? There’s no wrong answer.', ask: 'saw' },
    { at: 'hall', on: ['wick', 'vesper'], who: (s) => REPLY[s]?.[0] || 'wick', mood: (s) => REPLY[s]?.[1] || 'calm', t: (s) => REPLY[s]?.[2] || `You saw somebody from ${s}. I believe you, but I saw a different face on the same tape, and so did Vesper.` },
    { at: 'roof', on: [], t: (s) => `Wick and Vesper take you up to the roof. A huge tangle is hanging in the sky above you, held up by six ropes. It’s as big as a house, and it’s the colour of ${s}.` },
    { on: ['wick', 'vesper'], who: 'wick', mood: 'calm', t: 'That’s your grudge. When you blame somebody for something this terrible, your anger turns into a real thing and hangs over your head. Vesper and I each have one too.' },
    { who: 'vesper', mood: 'calm', t: 'Your magic comes from your grudge, so you need it. It’s also dangerous. Those six ropes are your lives, and each time you lose a fight, one of them snaps.' },
    { who: 'wick', mood: 'sad', t: 'If you lose a fight when there are no ropes left, your grudge falls on you. The last one that fell left a hole eleven blocks wide, and it took half of this fire hall with it.' },
    { at: 'street', on: ['wick', 'sorrel'], t: 'Down in the street, somebody is waiting for the three of you outside a pharmacy.' },
    { who: 'sorrel', mood: 'calm', t: 'Good evening. I’m Sorrel. I lead Alchemy, the school of potions, and this is my street. When I watched the tape, I saw one of Wick’s people kill Moss.' },
    { who: 'wick', mood: 'cross', t: 'It wasn’t one of mine, Sorrel. The door on that tape could be on this street. Let us knock on a few and ask what people saw.' },
    { who: 'sorrel', mood: 'cross', t: 'No. I think you’d find the person who saw it, and you’d make sure they never talked. If you want this street, you’ll have to win it from me.' },
    { on: ['vesper', 'sorrel'], who: 'vesper', mood: 'calm', t: 'Then we’ll fight you for it. Whoever wins the street gets to ask the questions. But fighting here will end the truce, and we won’t be able to take that back.' },
    { on: ['wick', 'sorrel'], who: 'wick', mood: 'glad', t: 'We don’t fight with our hands. We draw runes, and the runes call creatures that fight for us. I’ll stand beside you and explain each step. Are you ready?' },
  ] },
  short: { then: 'basics', last: 'Show me how', lines: [
    { at: 'city', on: [], t: 'Nine schools of magic share this city. Their friend Moss was killed, and each school blames another.' },
    { at: 'street', on: ['wick', 'sorrel'], who: 'wick', mood: 'calm', t: 'I’m Wick. Sorrel controls this street, and somebody here saw what happened. Beat Sorrel, and we can ask them.' },
  ] },
  two: { then: 1, last: 'Get ready', lines: [
    { at: 'street', on: ['wick', 'sorrel'], t: 'You won your first fight. High above the pharmacy, one of the six ropes holding up Sorrel’s grudge snaps, and the whole street hears it.' },
    { who: 'sorrel', mood: 'cross', t: 'I still have five ropes left. You won because I wasn’t ready for you, and that won’t happen again.' },
    { t: 'Sorrel is right. You attack again before dawn, and this time you lose. One of the ropes on your own grudge snaps too.' },
    { on: ['vesper', 'sorrel'], who: 'vesper', mood: 'calm', t: 'Sorrel has started hiding traps along the street, so being stronger won’t be enough tomorrow. You’ll play as me, and I’ll show you how to set traps of our own.' },
  ] },
  three: { then: 2, last: 'Finish the fight', lines: [
    { at: 'roof', ropes: 2, on: ['wick', 'vesper'], who: 'wick', mood: 'sad', t: 'We’ve been fighting for five nights now, and there are only two ropes left holding up your grudge. I can hear it creaking when I try to sleep.' },
    { who: 'vesper', mood: 'calm', t: 'Sorrel is in trouble too, with three ropes left. We’ve also taken most of the street. If we win one more attack, the rest of it is ours and the fight is over.' },
    { at: 'street', on: ['sorrel'], sprite: 'Dumpster', who: 'sorrel', mood: 'glad', t: 'You’ll have to get past my Dumpster first. I brought it to life, it’s very strong, and it isn’t going to move for you.' },
    { on: ['wick', 'vesper'], sprite: null, who: 'wick', mood: 'glad', t: 'We don’t have to beat the Dumpster. We only have to get it out of our way. I know somebody called The Dog Walker who can help us do that.' },
  ] },
  end: { then: 'home', last: 'Go and find that door', lines: [
    { at: 'street', on: ['sorrel'], who: 'sorrel', mood: 'sad', t: 'All right, you’ve won. The street is yours, and you can knock on any door you like. But please believe me about one thing. I didn’t kill Moss. Moss was my friend too.' },
    { on: ['wick', 'sorrel'], who: 'wick', mood: 'sad', t: 'Moss was everybody’s friend. That’s why this doesn’t make sense to any of us.' },
    { on: [], t: 'You knock on every door on the street. None of them is the door from the tape.' },
    { sprite: 'Moss’s Dog', t: 'Moss’s dog has been following you all week. That night Vesper plays the tape one more time, and the dog sits down to watch it with you.' },
    { at: 'tape', sprite: null, t: 'The dog stays quiet when the killer appears. Then a floorboard creaks on the tape, close to the camera, on the other side of the door. The dog starts to bark.' },
    { at: 'hall', on: ['wick', 'vesper'], who: 'vesper', mood: 'sad', t: 'Somebody was home. They were standing right behind that door when Moss was killed, and they’ve never told anyone.' },
    { who: 'wick', mood: 'cross', t: (s) => `They were there, so they might know the killer’s real face. They could tell us if it really was ${s === 'Kindling' ? 'one of my people' : `somebody from ${s}`}. We have to find that door.` },
    { who: 'vesper', mood: 'calm', t: 'It’s somewhere in this city. Six other schools hold the rest of the streets, and each one is sure somebody else did it. They won’t let us in without a fight.' },
  ] },
};
// What's on screen at line n: the last place, people and drawing that were set.
export function frame(id, n, saw) {
  const l = SCENES[id].lines, now = l[n], val = (v) => (typeof v === 'function' ? v(saw) : v), last = (k) => { for (let i = n; i >= 0; i--) if (l[i][k] !== undefined) return l[i][k]; return null; };
  return { at: last('at'), on: last('on') || [], sprite: last('sprite'), ropes: last('ropes') || 6, who: val(now.who), mood: val(now.mood) || 'calm', t: val(now.t), ask: now.ask, end: n === l.length - 1 };
}
