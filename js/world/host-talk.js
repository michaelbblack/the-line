// What people one can talk to have to say. Plain data, no code: a second person is a second table of this shape.
//
// lines: id -> { say: [{ ar, en, tongue?, face?, hand?, do? }], more?, answers?, next? }
//   tongue   'ar' if he says this in Arabic (his mouth follows that text), otherwise English; both are always shown
//   face     an expression from FACES in host-face.js      hand: 0..1, how far he opens his hand as he speaks
//   do       'nod', 'point' (at `point` of his entry in host-plan.js), 'end' (the talk is over once this is said)
//   say      may also be { hours: [[from, to, line], ...] }: whichever holds at the hour of the day
//   more     questions that come up because of this        answers: these questions only, instead of those still open
//   keep     [name, value] remembered by this browser for the next visit
// ask: id -> { en, ar, to, if? }   what the visitor can say, and the line it leads to. Each is offered until it has been used.
// start: the first line. still: the first line for somebody who was here a few minutes ago. again: after longer than that, by what
//   was kept under `key`; `ask` is the question that does not count as one of the visitor's own.
// open: the questions offered from the start. turn: a question of his own, once `turnAfter` things have been asked.
// The Arabic avoids forms that suppose the visitor to be a man or a woman.
export const YOUSEF = {
  hail: { first: { ar: 'السلام عليكم، وأهلًا وسهلًا.', en: 'Peace be upon you, and welcome.', tongue: 'ar', face: 'warm', do: 'nod' }, again: { ar: 'أهلًا وسهلًا من جديد.', en: 'Welcome, once again.', tongue: 'ar', face: 'warm', do: 'nod' }, left: { ar: 'مع السلامة.', en: 'Go safely.', tongue: 'ar', face: 'polite', do: 'nod' } },
  start: 'hello', again: { key: 'live', yes: 'backYes', no: 'backNo', later: 'backLater', ask: 'change' }, still: 'still', turn: 'turn', turnAfter: 3, max: 4,
  open: ['who', 'shut', 'petition', 'district'], last: 'bye',
  lines: {
    hello: { say: [{ ar: 'الباب مغلق، أما أنا فلا. كيف أستطيع المساعدة؟', en: 'The door is shut; I am not. How can I help?', face: 'polite', hand: .5 }] },
    still: { say: [{ ar: 'نعم؟ الباب ما زال مغلقًا. هل من شيء آخر؟', en: 'Yes? The door is still shut. Is there anything else?', face: 'dry', hand: .4 }] },
    backYes: { say: [{ ar: 'سألتُ في المرة الماضية عن السكن هنا، وكان الجواب نعم. هل من بيت حتى الآن؟', en: 'Last time I asked about living here, and the answer was yes. Any house yet?', face: 'warm', do: 'nod' }], more: ['change'] },
    backNo: { say: [{ ar: 'كان الجواب في المرة الماضية أن السكن هنا غير وارد. وألاحظ أننا نلتقي من جديد.', en: 'Last time the answer was that you would not live here. I note that we meet again.', face: 'dry', do: 'nod' }], more: ['change'] },
    backLater: { say: [{ ar: 'كان الجواب في المرة الماضية: لاحقًا. وها قد صرنا لاحقًا.', en: 'Last time you told me to ask you later. It is now later.', face: 'dry' }], more: ['change'] },
    who: { say: [{ ar: 'اسمي يوسف، من المراسم. أستقبل من له موعد، وأعتذر لمن ليس له موعد.', en: 'My name is Yousef, of the protocol office. I receive those who have an appointment, and apologise to those who do not.', face: 'polite', hand: .5 }, { ar: 'والاعتذار هو معظم العمل.', en: 'The apologies are most of the work.', face: 'dry' }], more: ['long'] },
    shut: { say: [{ ar: 'هذه دار المحافظ. الباب لأصحاب المواعيد، والشرطة للباب، وأنا لكل ما بينهما.', en: 'This is the Governor\'s House. The door is for appointments, the police are for the door, and I am for everything in between.', face: 'plain', hand: .7 }], more: ['name', 'glass'] },
    name: { say: [{ ar: 'بلا اسم عن قصد. من له عمل هنا يعرف الدار، وللجميع مكتب المراجعين المجاور، واسمه مكتوب عليه.', en: 'It has no name on purpose. Those with business here know the house. For everyone else there is the office next door, and that one does have its name on it.', face: 'plain', hand: .4 }] },
    glass: { say: [{ ar: 'خلف الزجاج ضوء. الزجاج محفور كي يمرّ الضوء ولا يمرّ الفضول.', en: 'Behind the glass there is light. It is etched, so that light passes and curiosity does not.', face: 'dry', hand: .3 }] },
    petition: { say: [{ ar: 'المعاملات لا تُسلَّم هنا، بل في مكتب المراجعين، وهو مفتوح للجميع. هل أشير إلى الطريق؟', en: 'Petitions are not handed in here but at the Petitions Office, which is open to all. Shall I point the way?', face: 'ask', hand: .6 }], answers: ['point', 'noPoint'], more: ['majlis'] },
    point: { say: [{ ar: 'من هناك، على هذا الجانب نفسه. الباب الأول للشبابيك، والثاني، بعد المصاعد، للمجلس.', en: 'That way, on this same side. The first door is for the counters. The second, past the lifts, is for the majlis.', face: 'polite', do: 'point' }] },
    noPoint: { say: [{ ar: 'كما يحب الضيف. لن يتحرك المكتب من مكانه.', en: 'As the guest wishes. The office is not going anywhere.', face: 'dry' }] },
    majlis: { say: [{ ar: 'يجلس الناس على ثلاثة جوانب، وتُصبّ القهوة، ثم يقول كل واحد ما جاء من أجله. وأحيانًا تكون القهوة أطول من الشكوى.', en: 'People sit along three walls, coffee is poured, and each says what he came for. Sometimes the coffee takes longer than the complaint.', face: 'warm', hand: .6 }] },
    district: { say: [{ ar: 'هذا حيّ الحكم: اثنتان وثلاثون دارًا في صفّين، على ارتفاع مئتي متر. ومن هنا تُدار المدينة.', en: 'This is The Seat: thirty-two houses in two rows, two hundred metres up. The city is run from here.', face: 'plain', hand: .7 }, { ar: 'أمامنا الجامع الكبير، وبجانبه دار العدل، وحولنا التراخيص والضرائب. يمكن قضاء يوم كامل هنا، وبعض الناس يفعلون.', en: 'Across from us is the Grand Mosque, with the House of Justice beside it. Around us are licences and taxes. One could spend a whole day here, and some people do.', face: 'dry', hand: .5 }], more: ['lost'] },
    lost: { say: [{ ar: 'المدينة خطّ واحد، ومع ذلك أُسأل عن الطريق كل يوم. والجواب دائمًا واحد من اثنين.', en: 'The city is one line, and still I am asked the way every day. The answer is always one of two.', face: 'dry', hand: .5 }] },
    long: { say: { hours: [
      [5, 11, { ar: 'منذ الصباح. هذه ساعة أصحاب المعاملات، وملفاتهم أكبر من معاملاتهم.', en: 'Since this morning. This is the hour of people with petitions, and their files are larger than their petitions.', face: 'dry' }],
      [11, 15, { ar: 'إنه وقت الظهر، كما يقال لي. الشمس فوق السطح، أما هنا فلنا المصابيح.', en: 'It is the middle of the day, I am told. The sun is up at the roof. Down here we have the lamps.', face: 'dry' }],
      [15, 18, { ar: 'اقترب المساء. بعد قليل يمتلئ الممشى، وأصير أنا الوحيد الواقف في مكانه.', en: 'Evening is near. Soon the boulevard will fill with people strolling, and I shall be the one man standing still.', face: 'warm' }],
      [18, 22.5, { ar: 'هذا أجمل الأوقات: الممشى مليء بالناس، ولا أحد يريد ختمًا.', en: 'This is the best time of day: the boulevard is full of people, and not one of them wants a stamp.', face: 'warm' }],
      [22.5, 29, { ar: 'تأخر الوقت. المدينة تنام، أما الباب وأنا فلا.', en: 'It is late. The city sleeps. The door and I do not.', face: 'polite' }]] } },
    turn: { say: [{ ar: 'والآن سؤال مني: هل تطيب السكنى في مدينة عرضها مئتا متر؟', en: 'Now a question from me: would you live in a city two hundred metres wide?', face: 'ask', hand: .5 }], answers: ['liveYes', 'liveNo', 'liveLater'] },
    liveYes: { say: [{ ar: 'سأذكر ذلك. وطابور السكن عند مكتب العمل والإسكان، لا عندي.', en: 'I shall remember that. The queue for housing is at Labour and Housing, not with me.', face: 'warm', do: 'nod' }], keep: ['live', 'yes'] },
    liveNo: { say: [{ ar: 'جواب صادق. والأفق موجود عندنا، لكنه عند طرفَي الخط.', en: 'An honest answer. We do have a horizon. It is kept at either end.', face: 'dry' }], keep: ['live', 'no'] },
    liveLater: { say: [{ ar: 'جواب دبلوماسي. في المراسم مكان لمن يجيب هكذا.', en: 'A diplomatic answer. There is a place in protocol for people who answer like that.', face: 'warm' }], keep: ['live', 'later'] },
    bye: { say: [{ ar: 'في أمان الله. سيبقى الباب هنا، مغلقًا كعادته.', en: 'God keep you. The door will still be here, shut as usual.', tongue: 'ar', face: 'warm', do: 'end' }] },
  },
  ask: {
    who: { en: 'May I ask who you are?', ar: 'من حضرتك؟', to: 'who' }, shut: { en: 'Why is this house shut?', ar: 'لماذا هذه الدار مغلقة؟', to: 'shut' },
    petition: { en: 'Where do I take a petition?', ar: 'أين تُقدَّم المعاملات؟', to: 'petition' }, district: { en: 'What is this district?', ar: 'ما هذا الحيّ؟', to: 'district' },
    long: { en: 'Have you been standing here long?', ar: 'منذ متى وأنت واقف هنا؟', to: 'long' }, name: { en: 'Why is there no name on it?', ar: 'لماذا لا اسم عليها؟', to: 'name' }, glass: { en: 'What is behind the glass?', ar: 'ماذا خلف الزجاج؟', to: 'glass' },
    point: { en: 'Yes, please.', ar: 'نعم، من فضلك.', to: 'point' }, noPoint: { en: 'No need, thank you.', ar: 'لا داعي، شكرًا.', to: 'noPoint' }, majlis: { en: 'What happens in the majlis?', ar: 'ماذا يجري في المجلس؟', to: 'majlis' },
    lost: { en: 'Do people get lost here?', ar: 'هل يضيع الناس هنا؟', to: 'lost' }, change: { en: 'Ask me your question again.', ar: 'أعد عليّ سؤالك.', to: 'turn' },
    liveYes: { en: 'Yes, gladly.', ar: 'نعم، بكل سرور.', to: 'liveYes' }, liveNo: { en: 'No. I like a horizon.', ar: 'لا، أحب الأفق.', to: 'liveNo' }, liveLater: { en: 'Ask me again later.', ar: 'اسألني لاحقًا.', to: 'liveLater' },
    bye: { en: 'Thank you. Goodbye.', ar: 'شكرًا. مع السلامة.', to: 'bye' },
  },
};
