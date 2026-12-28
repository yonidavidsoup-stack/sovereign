/** What leaders say while they haggle over a big deal. Lines are separated by '|'. {n} is a sum of gold, {x} is what the deal is about, {r} is something they want on top. */
export type Manner = 'loud' | 'smooth' | 'formal';
export type Beat = 'open' | 'bid' | 'down' | 'firm' | 'last' | 'charmed' | 'cold' | 'stay' | 'go' | 'twist' | 'sweet' | 'low' | 'done' | 'end';
export const MANNER: Record<string, Manner> = { norrhald: 'loud', izcal: 'loud', oronga: 'loud', caelwyn: 'loud', m1: 'loud', aurelia: 'smooth', velmora: 'smooth', kharzan: 'smooth', mbara: 'smooth' };
export const LINES: Record<Manner, Record<Beat, string>> = {
  loud: {
    open: '{x}? Ha! That costs {n}. Do not cry, just count.|You want {x}. I want {n} gold. Now we both know what we want.', bid: 'For {x}? I give you {n}. It is a lot. I counted twice.|{n} gold for {x}. My cousins say I am too kind.',
    down: 'Hrm. {n}. My wife will yell at me.|You push hard. I like it. {n}.|Fine, fine! {n}. Stop looking at me like that.', firm: 'We are close now, you and me. {n}, and not much more talk.|My feet are in the mud here. {n}.',
    last: 'Enough! {n}. Yes or no?|My beer is getting warm. {n}, last word.', charmed: 'HA! Good one. For that, {n}.|You are funny. I hate how much I like you. {n}.', cold: 'Nice words. My purse has no ears.|Save it for a wedding toast.',
    stay: 'Wait, wait! Sit down. {n}!|Hey! Nobody leaves my table hungry. {n}.', go: 'Then go! The door is over there.|Bye! Watch the dog.', twist: 'Tell you what. Throw in {r}, and I say {n}.|I have an idea. Give me {r} too, then {n} is enough.',
    sweet: 'Ooh. That I can use. {n}, then.|Now you talk! {n}.', low: 'HA! Is that a joke? Tell me it is a joke.|My goat would refuse that. And she eats rope.', done: 'Ha! Done. Shake on it.|Deal! Now we eat.', end: 'I am done. Come back when you are serious.|Bah! Enough. My head hurts.' },
  smooth: {
    open: 'Ah, {x}. Excellent taste. Shall we say {n} gold?|For {x}, and only because it is you: {n}.', bid: 'I could part with {n} for {x}. I will regret it by morning.|{n} gold for {x}. A fair start, no?',
    down: 'You drive a hard bargain. {n}.|Very well, {n}. I shall tell people you robbed me.|Hm. {n}, and you owe me a dinner.', firm: 'We are nearly there, my friend. {n}.|I have very little room left. {n}.',
    last: 'My final word is {n}. After that, I have another meeting.|{n}. Take it, or we part as friends.', charmed: 'Oh, you are good at this. {n}.|Flattery! It works, sadly. {n}.', cold: 'Charming. The price is not moved.|Lovely words. I have heard them before, from poorer people.',
    stay: 'Now, now, do sit down. {n}.|Must you be so dramatic? {n}, then.', go: 'As you wish. Do close the door.|A pity. Safe travels.', twist: 'Let us be creative. Add {r}, and I could live with {n}.|Between us, I am short of a few things. {r}, and we call it {n}.',
    sweet: 'Now that is a thoughtful touch. {n}.|You came prepared. {n}, then.', low: 'I will pretend that I did not hear that.|Oh dear. Is your treasury all right?', done: 'Sold. A pleasure, as always.|Done! We should do this more often.', end: 'I think we are finished here.|This has stopped being fun. Good day.' },
  formal: {
    open: 'You ask for {x}. Its worth is {n} gold.|{x} is no small matter. We ask {n}.', bid: 'For {x}, my treasury offers {n}.|We value {x} at {n} gold.',
    down: 'After some thought: {n}.|My advisers object, but I say {n}.|I can yield a little. {n}.', firm: 'There is little left to yield. {n}.|You approach the limit of my patience and my purse. {n}.',
    last: 'Hear my final word: {n}.|I will say this once more, and only once. {n}.', charmed: 'You speak with grace. Let it be {n}.|Your courtesy is noted, and rewarded. {n}.', cold: 'Kind words do not alter the sum.|I thank you. The price stands.',
    stay: 'Do not rise yet. {n}.|One moment. Perhaps {n} would serve.', go: 'Then go in peace.|So be it. The matter is closed.', twist: 'There is another way. Include {r}, and {n} will suffice.|My people have need of {r}. Add that, and I ask only {n}.',
    sweet: 'A worthy addition. {n}, then.|This pleases us. {n}.', low: 'You insult this table.|I will assume that your interpreter made a mistake.', done: 'Then it is agreed.|Let it be written and sealed.', end: 'These talks are over.|We have nothing more to discuss today.' },
};
