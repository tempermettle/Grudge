// The story: short scenes, one line at a time. A line is { who, mood, t }, plus any of these:
//   at      where we are, from PLACES (it stays until the next one)
//   on      who's standing there, left then right (it stays too)
//   ask     'saw' stops for the question about the tape
//   sprite  a card drawing to show in the middle
// t can be a function of the school you saw on the tape. A line with nobody speaking is the narrator.
const REPLY = { Kindling: ['wick', 'cross', 'Kindling is my school. I know my people, and I don’t believe any of them did this. I just can’t prove it to you yet.'], Oathbinding: ['vesper', 'sad', 'Oathbinding is my school. I didn’t see one of mine on that tape, but I believe that you did.'] };

export const SCENES = {
  intro: { then: 'two', last: 'Keep reading', lines: [
    { at: 'city', on: [], t: 'In this city, magic is real. Nine schools of it share the streets, and they have never liked each other.' },
    { t: 'They kept a truce anyway, because of one person. Moss didn’t belong to any school, and was a friend to all nine.' },
    { at: 'tape', t: 'Three nights ago, Moss was killed on somebody’s front step. A doorbell camera recorded it, and a copy of the tape was sent to every school. Nobody knows whose door it was.' },
    { at: 'hall', on: ['wick', 'vesper'], t: 'You’ve just watched that tape in an old fire hall, with two people who each lead a school.' },
    { who: 'wick', mood: 'sad', t: 'I’m Wick. I lead Kindling, the school of fire magic. Moss was my friend, and I want to know who did this.' },
    { who: 'vesper', mood: 'calm', t: 'I’m Vesper. I lead Oathbinding, and we make promises that can’t be broken. All nine schools have watched this tape, and here’s our problem. Each school saw a different killer.' },
    { who: 'wick', mood: 'cross', t: 'It’s the same tape every time, but the face changes depending on who’s watching. So every school is sure it knows who did it, and they’re all blaming each other.' },
    { at: 'tape', on: [], who: 'vesper', mood: 'calm', t: 'Now you’ve seen it too. Moss is on the left, and the killer is on the right. Which school did your killer come from? There’s no wrong answer.', ask: 'saw' },
    { at: 'hall', on: ['wick', 'vesper'], who: (s) => REPLY[s]?.[0] || 'wick', mood: (s) => REPLY[s]?.[1] || 'calm', t: (s) => REPLY[s]?.[2] || `You saw somebody from ${s}. I believe you, but I saw a different face on the same tape, and so did Vesper.` },
    { at: 'roof', on: ['wick', 'vesper'], who: 'wick', mood: 'calm', t: 'There’s something else you should know. Some people in this city think that you did it, and right now nobody can prove them wrong.' },
    { who: 'vesper', mood: 'calm', t: 'When two people blame each other here, they settle it in the arena. Each time you win a fight, more of the city believes your side of the story.' },
    { who: 'wick', mood: 'sad', t: 'Each time you lose one, you have less left to fight with. If you lose too many, you’re finished, and nobody will ever listen to you again.' },
    { at: 'street', on: ['wick', 'sorrel'], t: 'Down in the street, somebody is waiting for the three of you outside a pharmacy.' },
    { who: 'sorrel', mood: 'calm', t: 'Good evening. I’m Sorrel. I lead Alchemy, the school of potions, and this is my street. When I watched the tape, I saw your face. I think you killed Moss.' },
    { who: 'wick', mood: 'cross', t: 'You’re wrong, Sorrel, and we can prove it. The door on that tape could be on this street. Let us knock on a few and ask what people saw.' },
    { who: 'sorrel', mood: 'cross', t: 'No. I think you’d find the person who saw it, and you’d make sure they never talked. If you want this street, you’ll have to win it from me.' },
    { on: ['vesper', 'sorrel'], who: 'vesper', mood: 'calm', t: 'Then we’ll fight you for it. Whoever wins is the one the city will believe, and they get to ask the questions. But fighting here will end the truce, and we won’t be able to take that back.' },
    { on: ['wick', 'sorrel'], who: 'wick', mood: 'glad', t: 'We don’t fight with our hands. We draw runes, and the runes call creatures that fight for us. I’ll stand beside you and explain each step. Are you ready?' },
  ] },
  short: { then: 'fundamentals', last: 'Show me how', lines: [
    { at: 'city', on: [], t: 'Moss got along with every school in the city. Three nights ago, somebody killed Moss.' },
    { at: 'street', on: ['wick', 'sorrel'], t: 'You think your rival, Sorrel, did it. Sorrel thinks you did.' },
    { t: 'Send your familiars into the arena and fight over why: Revenge, Love, Money, Jealousy or Fear. Win enough fights and the city believes you. Lose too many and you’re finished.' },
  ] },
  two: { then: 'three', last: 'Keep reading', lines: [
    { at: 'street', on: ['wick', 'sorrel'], t: 'You won your first fight. People watched it from their windows, and a few of them are starting to believe you.' },
    { who: 'sorrel', mood: 'cross', t: 'One fight doesn’t prove anything. You won because I wasn’t ready for you, and that won’t happen again.' },
    { t: 'Sorrel is right. You attack again before dawn, and this time you lose. The people at the windows aren’t so sure about you now.' },
    { on: ['vesper', 'sorrel'], who: 'vesper', mood: 'calm', t: 'Sorrel has started hiding traps along the street, so being stronger won’t be enough tomorrow. You’ll play as me, and I’ll show you how to set traps of our own.' },
  ] },
  three: { then: 'end', last: 'Keep reading', lines: [
    { at: 'roof', on: ['wick', 'vesper'], who: 'wick', mood: 'sad', t: 'We’ve been fighting for five nights now, and you can’t afford to lose many more. If you do, Sorrel’s story is the one everybody will remember.' },
    { who: 'vesper', mood: 'calm', t: 'Sorrel is in trouble too. Most of the street believes us now. If we win one more attack, the rest of it will, and the fight is over.' },
    { at: 'street', on: ['sorrel'], sprite: 'Dumpster', who: 'sorrel', mood: 'glad', t: 'You’ll have to get past my Dumpster first. I brought it to life, it’s very strong, and it isn’t going to move for you.' },
    { on: ['wick', 'vesper'], sprite: null, who: 'wick', mood: 'glad', t: 'We don’t have to beat the Dumpster. We only have to get it out of our way. I know somebody called The Dog Walker who can help us do that.' },
  ] },
  end: { then: 'home', last: 'Go and find that door', lines: [
    { at: 'street', on: ['sorrel'], who: 'sorrel', mood: 'sad', t: 'All right, you’ve won. The whole street believes you, and you can knock on any door you like. But please believe me about one thing. I didn’t kill Moss. Moss was my friend too.' },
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
  return { at: last('at'), on: last('on') || [], sprite: last('sprite'), who: val(now.who), mood: val(now.mood) || 'calm', t: val(now.t), ask: now.ask, end: n === l.length - 1 };
}
