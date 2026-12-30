// The story: short scenes, one line at a time. A line is { who, mood, t }, plus any of these:
//   at      where we are, from PLACES (it stays until the next one)
//   on      who's standing there, left then right (it stays too)
//   ask     'saw' stops for the question about the tape
//   sprite  a card drawing to show in the middle
// t can be a function of the school you saw on the tape. A line with nobody speaking is the narrator.
const REPLY = { Kindling: ['wick', 'cross', 'Us? You’re standing in our fire hall.'], Oathbinding: ['vesper', 'cross', 'I’m right here, you know.'] };

export const SCENES = {
  intro: { then: 0, last: 'Play the first rune', lines: [
    { at: 'city', on: [], t: 'Nine schools of magic run this city after dark. They’ve never liked each other.' },
    { at: 'tape', t: 'Three nights ago, somebody’s doorbell camera caught this.' },
    { who: 'wick', mood: 'sad', t: 'That’s Moss, on the left. No school, no side. Moss is the only reason we had a truce.' },
    { who: 'vesper', mood: 'sad', t: 'And that’s who killed them.' },
    { at: 'hall', on: ['wick', 'vesper'], who: 'wick', mood: 'cross', t: 'All nine schools have watched this tape. We each saw a different face.' },
    { at: 'tape', on: [], who: 'vesper', mood: 'calm', t: 'Now you’ve watched it. Who did you see?', ask: 'saw' },
    { at: 'hall', on: ['wick', 'vesper'], who: (s) => REPLY[s]?.[0] || 'wick', mood: (s) => REPLY[s]?.[1] || 'cross', t: (s) => REPLY[s]?.[2] || `${s}. You’re sure?` },
    { who: 'vesper', mood: 'calm', t: 'They’re sure. Everybody’s sure. Come up to the roof.' },
    { at: 'roof', on: [], t: (s) => `Something creaks overhead. It’s as big as a house, and it’s the colour of ${s}.` },
    { on: ['wick', 'vesper'], who: 'wick', mood: 'glad', t: 'That’s your grudge. It showed up the second you picked a face. Everybody up here’s got one.' },
    { who: 'vesper', mood: 'calm', t: 'It’s where your magic comes from. Six ropes hold it up. Think of them as lives.' },
    { who: 'wick', mood: 'calm', t: 'Lose a fight and one snaps. Run out and it comes down. The last one left a hole eleven blocks wide.' },
    { who: 'vesper', mood: 'calm', t: 'It took half my chapel and most of this fire hall. We don’t trust each other, but we’ll both stand beside you.' },
    { at: 'street', on: ['wick', 'sorrel'], who: 'sorrel', mood: 'glad', t: 'Somebody new. How nice. I know who I saw on that tape, and they were standing about where you are.' },
    { who: 'wick', mood: 'cross', t: 'That’s Sorrel. Runs a pharmacy. Don’t drink anything.' },
    { on: ['vesper', 'sorrel'], who: 'vesper', mood: 'calm', t: 'Nobody has played a rune in this street since the truce. The first one ends it, and there’s no taking it back.' },
    { on: ['wick', 'sorrel'], who: 'wick', mood: 'glad', t: 'So. You want to do the honours?' },
  ] },
  two: { then: 1, last: 'Get ready', lines: [
    { at: 'street', on: ['wick', 'sorrel'], t: 'Over the pharmacy roof, a rope snaps. Everybody hears it.' },
    { who: 'sorrel', mood: 'calm', t: 'One. I had a spare.' },
    { who: 'wick', mood: 'glad', t: 'Did you see that? First night out!' },
    { on: ['vesper', 'sorrel'], who: 'vesper', mood: 'calm', t: 'I saw somebody win a fight with their fists. Sorrel’s been setting traps ever since. Now we do too.' },
  ] },
  three: { then: 2, last: 'Finish it', lines: [
    { at: 'roof', ropes: 2, on: ['wick', 'vesper'], who: 'wick', mood: 'sad', t: 'Two ropes left on yours. I can hear it creaking from my bed.' },
    { who: 'vesper', mood: 'calm', t: 'Sorrel has three. And we’re two spots up on the track. One more win and it’s ours.' },
    { at: 'street', on: ['sorrel'], sprite: 'Dumpster', who: 'sorrel', mood: 'glad', t: 'You’ll want to go around. Oh, wait. There’s no around.' },
    { on: ['wick', 'vesper'], sprite: null, who: 'wick', mood: 'glad', t: 'Have I told you about The Dog Walker? You’re going to love The Dog Walker.' },
  ] },
  end: { then: 'home', last: 'Go and find out', lines: [
    { at: 'street', on: ['sorrel'], who: 'sorrel', mood: 'sad', t: 'Fine. The street’s yours. But I didn’t kill Moss. I liked Moss.' },
    { on: ['wick', 'vesper'], who: 'wick', mood: 'calm', t: 'Everybody liked Moss.' },
    { on: [], sprite: 'Moss’s Dog', t: 'Moss’s dog has been following you all week. Vesper plays the tape one more time, and it watches with you.' },
    { at: 'tape', sprite: null, t: 'It doesn’t bark at the face. It barks at the door behind the camera.' },
    { at: 'hall', on: ['wick', 'vesper'], who: 'vesper', mood: 'sad', t: 'Somebody was home.' },
    { who: 'wick', mood: 'cross', t: (s) => `Could still be ${s === 'Kindling' ? 'one of us' : s}. Eight more schools to go. Somebody knows whose door that is.` },
  ] },
};
// What's on screen at line n: the last place, people and drawing that were set.
export function frame(id, n, saw) {
  const l = SCENES[id].lines, now = l[n], val = (v) => (typeof v === 'function' ? v(saw) : v), last = (k) => { for (let i = n; i >= 0; i--) if (l[i][k] !== undefined) return l[i][k]; return null; };
  return { at: last('at'), on: last('on') || [], sprite: last('sprite'), ropes: last('ropes') || 6, who: val(now.who), mood: val(now.mood) || 'calm', t: val(now.t), ask: now.ask, end: n === l.length - 1 };
}
