/**
 * Verified NCERT Curriculum Database (Classes 1 to 8)
 * Supports both:
 *  - 'classic_rationalised': NCERT Rationalised Textbooks (Widely used across CBSE/State schools)
 *  - 'ncf_2024': NCERT New NCF-SE 2023 / NEP 2020 Edition Textbooks (2024–27 rollout)
 *
 * Also supports runtime syllabus/edition overrides stored in the database.
 */

export const EDITIONS = [
  {
    id: 'ncf_2024',
    name: 'New NCF-SE Edition (2024–27)',
    shortName: 'New NCF (2024–27)',
    description:
      'Latest NCERT textbooks aligned with NEP 2020 & NCF-SE 2023 (Our Wondrous World, Curiosity, Ganita Prakash, Maths Mela, Santoor, Mridang, Exploring Society).',
  },
  {
    id: 'classic_rationalised',
    name: 'Rationalised NCERT Edition (Classic)',
    shortName: 'Classic / Rationalised',
    description:
      'Complete rationalised NCERT textbook series across all Classes 1–8 (Looking Around, Math-Magic, Marigold, Rimjhim, Vasant, Science, Social Science, Ruchira).',
  },
];

export const LANGUAGES = [
  { id: 'English', label: 'English', nativeLabel: 'English' },
  { id: 'Hindi', label: 'Hindi', nativeLabel: 'हिन्दी (Hindi Medium)' },
  { id: 'Sanskrit', label: 'Sanskrit', nativeLabel: 'संस्कृतम् (Sanskrit)' },
];

/**
 * Helper to create chapter objects cleanly
 */
function ch(number, title, extra = {}) {
  return {
    id: `ch-${number}-${title
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097f]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40)}`,
    number,
    title,
    hindiTitle: extra.hindiTitle || null,
    unit: extra.unit || null,
    bookPart: extra.bookPart || null,
    topics: extra.topics || [],
  };
}

/**
 * Structured Curriculum Catalog:
 * Array of textbooks. Each entry defines:
 *  - id, edition, classNum (1..8), language ('English'|'Hindi'|'Sanskrit'),
 *    subject, textbookTitle, hindiTextbookTitle, syllabusYear, chapters[]
 */
export const NCERT_TEXTBOOKS = [
  // =========================================================================
  // CLASS 1 — NEW NCF-SE EDITION
  // =========================================================================
  {
    id: 'ncf-c1-en-english',
    edition: 'ncf_2024',
    classNum: 1,
    language: 'English',
    subject: 'English',
    textbookTitle: 'Mridang (Class 1)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'Two Little Hands', { unit: 'Unit 1: My Family and Me', topics: ['Body parts', 'Rhyming words', 'Simple actions'] }),
      ch(2, 'Greetings', { unit: 'Unit 1: My Family and Me', topics: ['Polite words', 'Good morning', 'Everyday greetings'] }),
      ch(3, 'Picture Time', { unit: 'Unit 2: Life Around Us', topics: ['Picture reading', 'Animals and birds', 'Observation'] }),
      ch(4, 'The Cap-seller and the Monkeys', { unit: 'Unit 2: Life Around Us', topics: ['Story comprehension', 'Cleverness', 'Sequencing'] }),
      ch(5, 'A Farm', { unit: 'Unit 2: Life Around Us', topics: ['Farm animals', 'Animal sounds', 'Vocabulary'] }),
      ch(6, 'Fun with Pictures', { unit: 'Unit 3: Food', topics: ['Fruits and vegetables', 'Naming words', 'Colors'] }),
      ch(7, 'The Food We Eat', { unit: 'Unit 3: Food', topics: ['Healthy food', 'Meals of the day', 'Good habits'] }),
      ch(8, 'The Four Seasons', { unit: 'Unit 4: Seasons', topics: ['Summer', 'Monsoon', 'Winter', 'Spring'] }),
      ch(9, "Anandi's Rainbow", { unit: 'Unit 4: Seasons', topics: ['Rainbow colors', 'Nature', 'Imagination'] }),
    ],
  },
  {
    id: 'ncf-c1-en-maths',
    edition: 'ncf_2024',
    classNum: 1,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Joyful Mathematics (Class 1)',
    hindiTextbookTitle: 'आनंदमय गणित (कक्षा 1)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'Finding the Furry Cat! (Pre-number Concepts)', { hindiTitle: 'रोएँदार बिल्ली को खोजना', topics: ['Inside-outside', 'Top-bottom', 'Near-far', 'Above-below'] }),
      ch(2, 'What is Long? What is Round? (Shapes)', { hindiTitle: 'क्या लंबा, क्या गोल?', topics: ['3D shapes', 'Rolling and sliding', 'Sorting shapes'] }),
      ch(3, 'Mango Treat (Numbers 1 to 9)', { hindiTitle: 'आम की दावत (1 से 9 तक संख्याएँ)', topics: ['Counting 1 to 9', 'One-to-one correspondence', 'More or less'] }),
      ch(4, 'Making 10 (Numbers 10 to 20)', { hindiTitle: 'दस बनाना (10 से 20 तक संख्याएँ)', topics: ['Concept of zero', 'Bundles of ten', 'Numbers 10 to 20'] }),
      ch(5, 'How Many? (Addition and Subtraction of Single Digit Numbers)', { hindiTitle: 'कितने हैं?', topics: ['Single-digit addition', 'Single-digit subtraction', 'Word stories'] }),
      ch(6, 'Vegetable Farm (Addition and Subtraction up to 20)', { hindiTitle: 'सब्ज़ी का खेत', topics: ['Addition up to 20', 'Subtraction up to 20', 'Number line'] }),
      ch(7, "Lina's Family (Measurement)", { hindiTitle: 'लीना का परिवार (मापन)', topics: ['Longer-shorter', 'Taller-shorter', 'Heavier-lighter'] }),
      ch(8, 'Fun with Numbers (Numbers 21 to 99)', { hindiTitle: 'संख्याओं का खेल (21 से 99)', topics: ['Tens and ones', 'Counting up to 99', 'Number order'] }),
      ch(9, 'Utsav (Patterns)', { hindiTitle: 'उत्सव (पैटर्न)', topics: ['Repeating patterns', 'Shape patterns', 'Number patterns'] }),
      ch(10, 'How Do I Spend My Day? (Time)', { hindiTitle: 'मैं अपना दिन कैसे बिताता हूँ? (समय)', topics: ['Morning, afternoon, evening, night', 'Days of the week', 'Daily routine'] }),
      ch(11, 'How Many Times? (Multiplication)', { hindiTitle: 'कितनी बार?', topics: ['Repeated addition', 'Equal groups'] }),
      ch(12, 'How Much Can We Spend? (Money)', { hindiTitle: 'हम कितना खर्च कर सकते हैं? (मुद्रा)', topics: ['Indian coins and notes', 'Simple shopping'] }),
      ch(13, 'So Many Toys (Data Handling)', { hindiTitle: 'इतने सारे खिलौने (आँकड़ों का प्रबंधन)', topics: ['Counting objects', 'Sorting and grouping', 'Simple tables'] }),
    ],
  },

  // =========================================================================
  // CLASS 1 — CLASSIC / RATIONALISED EDITION
  // =========================================================================
  {
    id: 'classic-c1-en-english',
    edition: 'classic_rationalised',
    classNum: 1,
    language: 'English',
    subject: 'English',
    textbookTitle: 'Marigold (Class 1)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'A Happy Child / Three Little Pigs', { unit: 'Unit 1' }),
      ch(2, 'After a Bath / The Bubble, the Straw and the Shoe', { unit: 'Unit 2' }),
      ch(3, 'One Little Kitten / Lalu and Peelu', { unit: 'Unit 3' }),
      ch(4, 'Once I Saw a Little Bird / Mittu and the Yellow Mango', { unit: 'Unit 4' }),
      ch(5, 'Merry-Go-Round / Circle', { unit: 'Unit 5' }),
      ch(6, 'If I Were an Apple / Our Tree', { unit: 'Unit 6' }),
      ch(7, 'A Kite / Sundari', { unit: 'Unit 7' }),
      ch(8, 'A Little Turtle / The Tiger and the Mosquito', { unit: 'Unit 8' }),
      ch(9, 'Clouds / Anandi’s Rainbow', { unit: 'Unit 9' }),
      ch(10, 'Flying-Man / The Tailor and his Friend', { unit: 'Unit 10' }),
    ],
  },
  {
    id: 'classic-c1-hi-hindi',
    edition: 'classic_rationalised',
    classNum: 1,
    language: 'Hindi',
    subject: 'Hindi',
    textbookTitle: 'रिमझिम (कक्षा 1)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'झूला'),
      ch(2, 'आम की कहानी'),
      ch(3, 'पत्ते ही पत्ते'),
      ch(4, 'पकौड़ी'),
      ch(5, 'छुक-छुक गाड़ी'),
      ch(6, 'रसोईघर'),
      ch(7, 'चूहो! म्याऊँ सो रही है'),
      ch(8, 'बंदर और गिलहरी'),
      ch(9, 'पतंग'),
      ch(10, 'गेंद-बल्ला'),
      ch(11, 'बंदर गया खेत में भाग'),
      ch(12, 'एक बुढ़िया'),
      ch(13, 'मैं भी...'),
      ch(14, 'लालू और पीलू'),
      ch(15, 'चकई के चकदुम'),
      ch(16, 'छोटी का कमाल'),
      ch(17, 'चार चने'),
      ch(18, 'भगदड़'),
      ch(19, 'हलीम चला चाँद पर'),
    ],
  },
  {
    id: 'classic-c1-en-maths',
    edition: 'classic_rationalised',
    classNum: 1,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Math-Magic (Class 1)',
    hindiTextbookTitle: 'गणित का जादू (कक्षा 1)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Shapes and Space', { hindiTitle: 'आकृतियाँ और स्थान' }),
      ch(2, 'Numbers from One to Nine', { hindiTitle: 'एक से नौ तक की संख्याएँ' }),
      ch(3, 'Addition', { hindiTitle: 'जोड़' }),
      ch(4, 'Subtraction', { hindiTitle: 'घटाव' }),
      ch(5, 'Numbers from Ten to Twenty', { hindiTitle: 'दस से बीस तक की संख्याएँ' }),
      ch(6, 'Time', { hindiTitle: 'समय' }),
      ch(7, 'Measurement', { hindiTitle: 'माप' }),
      ch(8, 'Numbers from Twenty-one to Fifty', { hindiTitle: 'इक्कीस से पचास तक की संख्याएँ' }),
      ch(9, 'Data Handling', { hindiTitle: 'आँकड़ों का उपयोग' }),
      ch(10, 'Patterns', { hindiTitle: 'पैटर्न' }),
      ch(11, 'Numbers', { hindiTitle: 'संख्याएँ' }),
      ch(12, 'Money', { hindiTitle: 'मुद्रा' }),
      ch(13, 'How Many', { hindiTitle: 'बताओ कितने' }),
    ],
  },

  // =========================================================================
  // CLASS 2 — NEW NCF-SE EDITION
  // =========================================================================
  {
    id: 'ncf-c2-en-maths',
    edition: 'ncf_2024',
    classNum: 2,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Joyful Mathematics (Class 2)',
    hindiTextbookTitle: 'आनंदमय गणित (कक्षा 2)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'A Day at the Beach (Counting in Groups)', { hindiTitle: 'समुद्र तट पर एक दिन', topics: ['Grouping in tens', 'Counting objects', 'Place value'] }),
      ch(2, 'Shapes Around Us (3D Shapes)', { hindiTitle: 'हमारे चारों ओर आकृतियाँ', topics: ['Cube, cuboid, cone, cylinder, sphere', 'Faces and corners'] }),
      ch(3, 'Fun with Numbers (Numbers 1 to 100)', { hindiTitle: 'संख्याओं के साथ मस्ती', topics: ['Number line', 'Skip counting', 'Before-after-between'] }),
      ch(4, 'Shadow Story (Togalu) (2D Shapes)', { hindiTitle: 'छाया की कहानी', topics: ['Circle, triangle, rectangle, square', 'Tracing shapes'] }),
      ch(5, 'Playing with Lines (Orientations of a Line)', { hindiTitle: 'रेखाओं का खेल', topics: ['Standing, sleeping, slanting, curved lines'] }),
      ch(6, 'Decoration for Festival (Addition and Subtraction)', { hindiTitle: 'त्योहार की सजावट', topics: ['2-digit addition', '2-digit subtraction', 'Word problems'] }),
      ch(7, "Rani's Gift (Measurement)", { hindiTitle: 'रानी का उपहार', topics: ['Length, weight, capacity', 'Non-standard units'] }),
      ch(8, 'Grouping and Sharing (Multiplication and Division)', { hindiTitle: 'समूह बनाना और बाँटना', topics: ['Equal groups', 'Tables', 'Fair sharing'] }),
      ch(9, 'Which Season is it? (Measurement of Time)', { hindiTitle: 'यह कौन सा मौसम है?', topics: ['Months of the year', 'Seasons', 'Calendar'] }),
      ch(10, 'Fun at the Fair (Money)', { hindiTitle: 'मेले में मज़ा', topics: ['Rupees and paise', 'Making amounts', 'Change'] }),
      ch(11, 'Data Handling', { hindiTitle: 'आँकड़ों का प्रबंधन', topics: ['Tally marks', 'Pictographs', 'Reading charts'] }),
    ],
  },

  // =========================================================================
  // CLASS 2 — CLASSIC / RATIONALISED EDITION
  // =========================================================================
  {
    id: 'classic-c2-en-english',
    edition: 'classic_rationalised',
    classNum: 2,
    language: 'English',
    subject: 'English',
    textbookTitle: 'Marigold (Class 2)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'First Day at School / Haldi’s Adventure', { unit: 'Unit 1' }),
      ch(2, 'I am Lucky! / I Want', { unit: 'Unit 2' }),
      ch(3, 'A Smile / The Wind and the Sun', { unit: 'Unit 3' }),
      ch(4, 'Rain / Storm in the Garden', { unit: 'Unit 4' }),
      ch(5, 'Zoo Manners / Funny Bunny', { unit: 'Unit 5' }),
      ch(6, 'Mr. Nobody / Curlylocks and the Three Bears', { unit: 'Unit 6' }),
      ch(7, 'On My Blackboard I Can Draw / Make it Shorter', { unit: 'Unit 7' }),
      ch(8, 'I am the Music Man / The Mumbai Musicians', { unit: 'Unit 8' }),
      ch(9, 'Granny Granny Please Comb my Hair / The Magic Porridge Pot', { unit: 'Unit 9' }),
      ch(10, 'Strange Talk / The Grasshopper and the Ant', { unit: 'Unit 10' }),
    ],
  },
  {
    id: 'classic-c2-hi-hindi',
    edition: 'classic_rationalised',
    classNum: 2,
    language: 'Hindi',
    subject: 'Hindi',
    textbookTitle: 'रिमझिम (कक्षा 2)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'ऊँट चला'),
      ch(2, 'भालू ने खेली फुटबॉल'),
      ch(3, 'म्याऊँ, म्याऊँ!!'),
      ch(4, 'अधिक बलवान कौन?'),
      ch(5, 'दोस्त की मदद'),
      ch(6, 'बहुत हुआ'),
      ch(7, 'मेरी किताब'),
      ch(8, 'तितली और कली'),
      ch(9, 'बुलबुल'),
      ch(10, 'मीठी सारंगी'),
      ch(11, 'टेसू राजा बीच बाज़ार'),
      ch(12, 'बस के नीचे बाघ'),
      ch(13, 'सूरज जल्दी आना जी'),
      ch(14, 'नटखट चूहा'),
      ch(15, 'एक्की-दोक्की'),
    ],
  },
  {
    id: 'classic-c2-en-maths',
    edition: 'classic_rationalised',
    classNum: 2,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Math-Magic (Class 2)',
    hindiTextbookTitle: 'गणित का जादू (कक्षा 2)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'What is Long, What is Round?', { hindiTitle: 'क्या है लंबा, क्या है गोल?' }),
      ch(2, 'Counting in Groups', { hindiTitle: 'गिनो मगर समूह में' }),
      ch(3, 'How Much Can You Carry?', { hindiTitle: 'तुम कितना वज़न उठा सकते हो?' }),
      ch(4, 'Counting in Tens', { hindiTitle: 'दस-दस में गिनो' }),
      ch(5, 'Patterns', { hindiTitle: 'पैटर्न' }),
      ch(6, 'Footprints', { hindiTitle: 'पैरों के निशान' }),
      ch(7, 'Jugs and Mugs', { hindiTitle: 'जग और मग' }),
      ch(8, 'Tens and Ones', { hindiTitle: 'करो मज़े - दस के साथ' }),
      ch(9, 'My Funday', { hindiTitle: 'मज़ेदार दिन' }),
      ch(10, 'Add our Points', { hindiTitle: 'अंक जोड़ो' }),
      ch(11, 'Lines and Lines', { hindiTitle: 'रेखाएँ ही रेखाएँ' }),
      ch(12, 'Give and Take', { hindiTitle: 'लेना और देना' }),
      ch(13, 'The Longest Step', { hindiTitle: 'सबसे लंबा कदम' }),
      ch(14, 'Birds Come, Birds Go', { hindiTitle: 'आते पक्षी जाते पक्षी' }),
      ch(15, 'How Many Ponytails?', { hindiTitle: 'कितनी चोटियाँ हैं?' }),
    ],
  },

  // =========================================================================
  // CLASS 3 — NEW NCF-SE EDITION
  // =========================================================================
  {
    id: 'ncf-c3-en-english',
    edition: 'ncf_2024',
    classNum: 3,
    language: 'English',
    subject: 'English',
    textbookTitle: 'Santoor (Class 3)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'Colours', { unit: 'Unit 1: Fun with Friends' }),
      ch(2, 'Badal and Moti', { unit: 'Unit 1: Fun with Friends' }),
      ch(3, 'Best Friends', { unit: 'Unit 1: Fun with Friends' }),
      ch(4, 'Out in the Garden', { unit: 'Unit 2: Toys and Games' }),
      ch(5, 'Talking Toys', { unit: 'Unit 2: Toys and Games' }),
      ch(6, 'Paper Boats', { unit: 'Unit 2: Toys and Games' }),
      ch(7, 'The Big Laddoo', { unit: 'Unit 3: Good Food' }),
      ch(8, 'Thank God!', { unit: 'Unit 3: Good Food' }),
      ch(9, "Madhu's Wish", { unit: 'Unit 3: Good Food' }),
      ch(10, 'Night', { unit: 'Unit 4: The Sky' }),
      ch(11, 'Chanda Mama Counts the Stars', { unit: 'Unit 4: The Sky' }),
      ch(12, 'Chandrayaan', { unit: 'Unit 4: The Sky' }),
    ],
  },
  {
    id: 'ncf-c3-en-maths',
    edition: 'ncf_2024',
    classNum: 3,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Maths Mela (Class 3)',
    hindiTextbookTitle: 'गणित मेला (कक्षा 3)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, "What's in a Name?", { hindiTitle: 'नाम में क्या रखा है?', topics: ['Counting', 'Tally marks', 'Numbers up to 99'] }),
      ch(2, 'Toy Joy', { hindiTitle: 'खिलौनों की खुशी', topics: ['2D and 3D shapes', 'Faces of solids'] }),
      ch(3, 'Double Century', { hindiTitle: 'दोहरा शतक', topics: ['Numbers up to 200', 'Bundles of tens'] }),
      ch(4, 'Vacation with My Nani Maa', { hindiTitle: 'नानी माँ के साथ छुट्टियाँ', topics: ['2-digit addition and subtraction', 'Number line'] }),
      ch(5, 'Fun with Shapes', { hindiTitle: 'आकृतियों के साथ मज़ा', topics: ['Sides, corners', 'Tangrams'] }),
      ch(6, 'House of Hundreds – I', { hindiTitle: 'सैकड़े का घर – I', topics: ['Place value', 'Hundreds, tens, ones'] }),
      ch(7, 'Raksha Bandhan', { hindiTitle: 'रक्षाबंधन', topics: ['Multiplication tables', 'Equal sharing'] }),
      ch(8, 'Fair Share', { hindiTitle: 'बराबर हिस्सा', topics: ['Halves and quarters', 'Introduction to fractions'] }),
      ch(9, 'House of Hundreds – II', { hindiTitle: 'सैकड़े का घर – II', topics: ['Numbers up to 1000', 'Comparing numbers'] }),
      ch(10, 'Fun at Class Party!', { hindiTitle: 'कक्षा की पार्टी में मज़ा!', topics: ['Measuring length', 'Metre and centimetre'] }),
      ch(11, 'Filling and Lifting', { hindiTitle: 'भरना और उठाना', topics: ['Capacity (litres)', 'Weight (kilograms)'] }),
      ch(12, 'Give and Take', { hindiTitle: 'लेना और देना', topics: ['3-digit addition and subtraction'] }),
      ch(13, 'Time Goes On', { hindiTitle: 'समय बीतता जाता है', topics: ['Reading clock', 'Calendar'] }),
      ch(14, 'The Surajkund Fair', { hindiTitle: 'सूरजकुंड मेला', topics: ['Symmetry', 'Patterns', 'Data'] }),
    ],
  },
  {
    id: 'ncf-c3-en-evs',
    edition: 'ncf_2024',
    classNum: 3,
    language: 'English',
    subject: 'EVS',
    textbookTitle: 'Our Wondrous World (Class 3)',
    hindiTextbookTitle: 'हमारा अद्भुत संसार (कक्षा 3)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'Family and Friends', { unit: 'Unit 1: Our Families and Communities', hindiTitle: 'परिवार और मित्र' }),
      ch(2, 'Going to the Mela', { unit: 'Unit 1: Our Families and Communities', hindiTitle: 'मेले की सैर' }),
      ch(3, 'Celebrating Festivals', { unit: 'Unit 1: Our Families and Communities', hindiTitle: 'त्योहारों का आनंद' }),
      ch(4, 'Getting to Know Plants', { unit: 'Unit 2: Life Around Us', hindiTitle: 'पौधों को जानें' }),
      ch(5, 'Plants and Animals Live Together', { unit: 'Unit 2: Life Around Us', hindiTitle: 'पौधे और जंतु साथ-साथ' }),
      ch(6, 'Living in Harmony', { unit: 'Unit 2: Life Around Us', hindiTitle: 'मिलजुल कर रहना' }),
      ch(7, 'Water – A Precious Gift', { unit: 'Unit 3: Gifts of Nature', hindiTitle: 'जल – एक अनमोल उपहार' }),
      ch(8, 'Food We Eat', { unit: 'Unit 3: Gifts of Nature', hindiTitle: 'हमारा भोजन' }),
      ch(9, 'Staying Healthy and Happy', { unit: 'Unit 3: Gifts of Nature', hindiTitle: 'स्वस्थ और खुश रहना' }),
      ch(10, 'This World of Things', { unit: 'Unit 4: Things Around Us', hindiTitle: 'वस्तुओं की दुनिया' }),
      ch(11, 'Making Things', { unit: 'Unit 4: Things Around Us', hindiTitle: 'चीज़ें बनाना' }),
      ch(12, 'Taking Charge of Waste', { unit: 'Unit 4: Things Around Us', hindiTitle: 'कचरे का प्रबंधन' }),
    ],
  },

  // =========================================================================
  // CLASS 3 — CLASSIC / RATIONALISED EDITION
  // =========================================================================
  {
    id: 'classic-c3-en-english',
    edition: 'classic_rationalised',
    classNum: 3,
    language: 'English',
    subject: 'English',
    textbookTitle: 'Marigold (Class 3)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Good Morning / The Magic Garden', { unit: 'Unit 1' }),
      ch(2, 'Bird Talk / Nina and the Baby Sparrows', { unit: 'Unit 2' }),
      ch(3, 'Little by Little / The Enormous Turnip', { unit: 'Unit 3' }),
      ch(4, 'Sea Song / A Little Fish Story', { unit: 'Unit 4' }),
      ch(5, 'The Balloon Man / The Yellow Butterfly', { unit: 'Unit 5' }),
      ch(6, 'Trains / The Story of the Road', { unit: 'Unit 6' }),
      ch(7, 'Puppy and I / Little Tiger, Big Tiger', { unit: 'Unit 7' }),
      ch(8, "What's in the Mailbox? / My Silly Sister", { unit: 'Unit 8' }),
      ch(9, "Don't Tell / He is My Brother", { unit: 'Unit 9' }),
      ch(10, 'How Creatures Move / The Ship of the Desert', { unit: 'Unit 10' }),
    ],
  },
  {
    id: 'classic-c3-hi-hindi',
    edition: 'classic_rationalised',
    classNum: 3,
    language: 'Hindi',
    subject: 'Hindi',
    textbookTitle: 'रिमझिम (कक्षा 3)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'कक्कू'),
      ch(2, 'शेखीबाज़ मक्खी'),
      ch(3, 'चाँद वाली अम्मा'),
      ch(4, 'मन करता है'),
      ch(5, 'बहादुर बित्तो'),
      ch(6, 'हमसे सब कहते'),
      ch(7, 'टिपटिपवा'),
      ch(8, 'बंदर बाँट'),
      ch(9, 'अक्ल बड़ी या भैंस'),
      ch(10, 'क्योंजीमल और कैसे कैसलिया'),
      ch(11, 'मीरा बहन और बाघ'),
      ch(12, 'जब मुझको साँप ने काटा'),
      ch(13, 'मिर्च का मज़ा'),
      ch(14, 'सबसे अच्छा पेड़'),
    ],
  },
  {
    id: 'classic-c3-en-maths',
    edition: 'classic_rationalised',
    classNum: 3,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Math-Magic (Class 3)',
    hindiTextbookTitle: 'गणित का जादू (कक्षा 3)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Where to Look From', { hindiTitle: 'देखें किधर से' }),
      ch(2, 'Fun with Numbers', { hindiTitle: 'संख्याओं की उछल कूद' }),
      ch(3, 'Give and Take', { hindiTitle: 'कुछ लेना कुछ देना' }),
      ch(4, 'Long and Short', { hindiTitle: 'क्या लंबा क्या छोटा' }),
      ch(5, 'Shapes and Designs', { hindiTitle: 'आकृतियों का कमाल' }),
      ch(6, 'Fun with Give and Take', { hindiTitle: 'लेन-देन का खेल' }),
      ch(7, 'Time Goes On...', { hindiTitle: 'समय समय की बात' }),
      ch(8, 'Who is Heavier?', { hindiTitle: 'कौन किससे भारी?' }),
      ch(9, 'How Many Times?', { hindiTitle: 'बोलो भाई कितने गुना?' }),
      ch(10, 'Play with Patterns', { hindiTitle: 'पैटर्न की पहचान' }),
      ch(11, 'Jugs and Mugs', { hindiTitle: 'जग मग, जग मग' }),
      ch(12, 'Can We Share?', { hindiTitle: 'कैसे-कैसे बाँटें?' }),
      ch(13, 'Smart Charts!', { hindiTitle: 'स्मार्ट चार्ट!' }),
      ch(14, 'Rupees and Paise', { hindiTitle: 'रुपये और पैसे' }),
    ],
  },
  {
    id: 'classic-c3-en-evs',
    edition: 'classic_rationalised',
    classNum: 3,
    language: 'English',
    subject: 'EVS',
    textbookTitle: 'Looking Around (Class 3)',
    hindiTextbookTitle: 'आस-पास (कक्षा 3)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, "Poonam's Day Out", { hindiTitle: 'डाल-डाल पर, ताल-ताल पर' }),
      ch(2, 'The Plant Fairy', { hindiTitle: 'पौधों की परी' }),
      ch(3, 'Water O’ Water!', { hindiTitle: 'पानी रे पानी' }),
      ch(4, 'Our First School', { hindiTitle: 'हमारा पहला स्कूल' }),
      ch(5, "Chhotu's House", { hindiTitle: 'छोटू का घर' }),
      ch(6, 'Foods We Eat', { hindiTitle: 'खाना अपना-अपना' }),
      ch(7, 'Saying Without Speaking', { hindiTitle: 'बिन बोले बात' }),
      ch(8, 'Flying High', { hindiTitle: 'पंख फैलाएँ, उड़ते जाएँ' }),
      ch(9, "It's Raining", { hindiTitle: 'बादल आए, बारिश लाए' }),
      ch(10, 'What is Cooking', { hindiTitle: 'पकाएँ, खाएँ' }),
      ch(11, 'From Here to There', { hindiTitle: 'यहाँ से वहाँ' }),
      ch(12, 'Work We Do', { hindiTitle: 'काम अपने-अपने' }),
      ch(13, 'Sharing Our Feelings', { hindiTitle: 'छूकर देखें' }),
      ch(14, 'The Story of Food', { hindiTitle: 'कहाँ से आया, किसने पकाया' }),
      ch(15, 'Making Pots', { hindiTitle: 'आओ बनाएँ बर्तन' }),
      ch(16, 'Games We Play', { hindiTitle: 'खेल-खेल में' }),
      ch(17, 'Here Comes a Letter', { hindiTitle: 'चिट्ठी आई है' }),
      ch(18, 'A House Like This', { hindiTitle: 'ऐसे भी होते हैं घर' }),
      ch(19, 'Our Friends – Animals', { hindiTitle: 'हमारे साथी जानवर' }),
      ch(20, 'Drop by Drop', { hindiTitle: 'बूँद-बूँद से' }),
      ch(21, 'Families Can Be Different', { hindiTitle: 'तरह-तरह के परिवार' }),
      ch(22, 'Left-Right', { hindiTitle: 'दायाँ-बायाँ' }),
      ch(23, 'A Beautiful Cloth', { hindiTitle: 'कपड़ा सजा कैसे' }),
      ch(24, 'Web of Life', { hindiTitle: 'जीवन का जाल' }),
    ],
  },

  // =========================================================================
  // CLASS 4 — NEW NCF-SE EDITION
  // =========================================================================
  {
    id: 'ncf-c4-en-evs',
    edition: 'ncf_2024',
    classNum: 4,
    language: 'English',
    subject: 'EVS',
    textbookTitle: 'Our Wondrous World (Class 4)',
    hindiTextbookTitle: 'हमारा अद्भुत संसार (कक्षा 4)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'Living Together', { unit: 'Unit 1: Our Community', hindiTitle: 'मिलजुल कर रहना' }),
      ch(2, 'Exploring Our Neighbourhood', { unit: 'Unit 1: Our Community', hindiTitle: 'अपने पड़ोस को जानें' }),
      ch(3, 'Nature Trail', { unit: 'Unit 2: Life Around Us', hindiTitle: 'प्रकृति की सैर' }),
      ch(4, 'Growing up with Nature', { unit: 'Unit 2: Life Around Us', hindiTitle: 'प्रकृति के साथ बड़ा होना' }),
      ch(5, 'Food for Health', { unit: 'Unit 3: Health and Well-being', hindiTitle: 'स्वास्थ्य के लिए भोजन' }),
      ch(6, 'Happy and Healthy Living', { unit: 'Unit 3: Health and Well-being', hindiTitle: 'खुशहाल और स्वस्थ जीवन' }),
      ch(7, 'How Things Work', { unit: 'Unit 4: Things Around Us', hindiTitle: 'चीज़ें कैसे काम करती हैं' }),
      ch(8, 'How Things are Made', { unit: 'Unit 4: Things Around Us', hindiTitle: 'चीज़ें कैसे बनती हैं' }),
      ch(9, 'Different Lands, Different Lives', { unit: 'Unit 5: Our Environment', hindiTitle: 'अलग-अलग धरती, अलग-अलग जीवन' }),
      ch(10, 'Our Sky', { unit: 'Unit 5: Our Environment', hindiTitle: 'हमारा आकाश' }),
    ],
  },

  // =========================================================================
  // CLASS 4 — CLASSIC / RATIONALISED EDITION
  // =========================================================================
  {
    id: 'classic-c4-en-english',
    edition: 'classic_rationalised',
    classNum: 4,
    language: 'English',
    subject: 'English',
    textbookTitle: 'Marigold (Class 4)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, "Wake Up! / Neha's Alarm Clock", { unit: 'Unit 1' }),
      ch(2, 'Noses / The Little Fir Tree', { unit: 'Unit 2' }),
      ch(3, "Run! / Nasruddin's Aim", { unit: 'Unit 3' }),
      ch(4, 'Why? / Alice in Wonderland', { unit: 'Unit 4' }),
      ch(5, "Don't be Afraid of the Dark / Helen Keller", { unit: 'Unit 5' }),
      ch(6, "Hiawatha / The Scholar's Mother Tongue", { unit: 'Unit 6' }),
      ch(7, 'A Watering Rhyme / The Giving Tree / The Donkey', { unit: 'Unit 7' }),
      ch(8, 'Books / Going to Buy a Book', { unit: 'Unit 8' }),
      ch(9, 'The Naughty Boy / Pinocchio', { unit: 'Unit 9' }),
    ],
  },
  {
    id: 'classic-c4-hi-hindi',
    edition: 'classic_rationalised',
    classNum: 4,
    language: 'Hindi',
    subject: 'Hindi',
    textbookTitle: 'रिमझिम (कक्षा 4)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'मन के भोले-भाले बादल'),
      ch(2, 'जैसा सवाल वैसा जवाब'),
      ch(3, 'किरमिच की गेंद'),
      ch(4, 'पापा जब बच्चे थे'),
      ch(5, 'दोस्त की पोशाक'),
      ch(6, 'नाव बनाओ नाव बनाओ'),
      ch(7, 'दान का हिसाब'),
      ch(8, 'कौन?'),
      ch(9, 'स्वतंत्रता की ओर'),
      ch(10, 'थप्प रोटी थप्प दाल'),
      ch(11, 'पढ़क्कू की सूझ'),
      ch(12, 'सुनीता की पहिया कुर्सी'),
      ch(13, 'हुदहुद'),
      ch(14, 'मुफ़्त ही मुफ़्त'),
    ],
  },
  {
    id: 'classic-c4-en-maths',
    edition: 'classic_rationalised',
    classNum: 4,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Math-Magic (Class 4)',
    hindiTextbookTitle: 'गणित का जादू (कक्षा 4)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Building with Bricks', { hindiTitle: 'ईंटों से बनी इमारत' }),
      ch(2, 'Long and Short', { hindiTitle: 'लंबा और छोटा' }),
      ch(3, 'A Trip to Bhopal', { hindiTitle: 'भोपाल की सैर' }),
      ch(4, 'Tick-Tick-Tick', { hindiTitle: 'टिक-टिक-टिक' }),
      ch(5, 'The Way the World Looks', { hindiTitle: 'दुनिया कुछ ऐसी दिखती है' }),
      ch(6, 'The Junk Seller', { hindiTitle: 'कबाड़ीवाली' }),
      ch(7, 'Jugs and Mugs', { hindiTitle: 'जग और मग' }),
      ch(8, 'Carts and Wheels', { hindiTitle: 'गाड़ियाँ और पहिए' }),
      ch(9, 'Halves and Quarters', { hindiTitle: 'आधा और चौथाई' }),
      ch(10, 'Play with Patterns', { hindiTitle: 'पैटर्न के खेल' }),
      ch(11, 'Tables and Shares', { hindiTitle: 'पहाड़े और बँटवारे' }),
      ch(12, 'How Heavy? How Light?', { hindiTitle: 'कितना भारी? कितना हल्का?' }),
      ch(13, 'Fields and Fences', { hindiTitle: 'खेत और बाड़' }),
      ch(14, 'Smart Charts', { hindiTitle: 'स्मार्ट चार्ट' }),
    ],
  },
  {
    id: 'classic-c4-en-evs',
    edition: 'classic_rationalised',
    classNum: 4,
    language: 'English',
    subject: 'EVS',
    textbookTitle: 'Looking Around (Class 4)',
    hindiTextbookTitle: 'आस-पास (कक्षा 4)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Going to School', { hindiTitle: 'चलो, चलें स्कूल!' }),
      ch(2, 'Ear to Ear', { hindiTitle: 'कान-कान में' }),
      ch(3, 'A Day with Nandu', { hindiTitle: 'नंदू हाथी' }),
      ch(4, 'The Story of Amrita', { hindiTitle: 'अमृता की कहानी' }),
      ch(5, 'Anita and the Honeybees', { hindiTitle: 'अनीता की मधुमक्खियाँ' }),
      ch(6, "Omana's Journey", { hindiTitle: 'ओमाना का सफ़र' }),
      ch(7, 'From the Window', { hindiTitle: 'खिड़की से' }),
      ch(8, "Reaching Grandmother's House", { hindiTitle: 'नानी के घर तक' }),
      ch(9, 'Changing Families', { hindiTitle: 'बदलते परिवार' }),
      ch(10, 'Hu Tu Tu, Hu Tu Tu', { hindiTitle: 'हु तू तू, हु तू तू' }),
      ch(11, 'The Valley of Flowers', { hindiTitle: 'फुलवारी' }),
      ch(12, 'Changing Times', { hindiTitle: 'कैसे-कैसे बदले घर' }),
      ch(13, "A River's Tale", { hindiTitle: 'पहाड़ों से समुंदर तक' }),
      ch(14, "Basva's Farm", { hindiTitle: 'बसवा का खेत' }),
      ch(15, 'From Market to Home', { hindiTitle: 'मंडी से घर तक' }),
      ch(16, 'A Busy Month', { hindiTitle: 'चूँ-चूँ करती आई चिड़िया' }),
      ch(17, 'Nandita in Mumbai', { hindiTitle: 'नंदिता मुंबई में' }),
      ch(18, 'Too Much Water, Too Little Water', { hindiTitle: 'पानी कहीं ज़्यादा, कहीं कम' }),
      ch(19, 'Abdul in the Garden', { hindiTitle: 'जड़ों का जाल' }),
      ch(20, 'Eating Together', { hindiTitle: 'मिलकर खाएँ' }),
      ch(21, 'Food and Fun', { hindiTitle: 'खाना-खिलाना' }),
      ch(22, 'The World in my Home', { hindiTitle: 'दुनिया मेरे घर में' }),
      ch(23, 'Pochampalli', { hindiTitle: 'पोचमपल्ली' }),
      ch(24, 'Home and Abroad', { hindiTitle: 'दूर देश की बात' }),
      ch(25, 'Spicy Riddles', { hindiTitle: 'चटपटी पहेलियाँ' }),
      ch(26, 'Defence Officer: Wahida', { hindiTitle: 'फ़ौजी वहीदा' }),
      ch(27, 'Chuskit Goes to School', { hindiTitle: 'कोशिश हुई कामयाब' }),
    ],
  },

  // =========================================================================
  // CLASS 5 — NEW NCF-SE EDITION
  // =========================================================================
  {
    id: 'ncf-c5-en-evs',
    edition: 'ncf_2024',
    classNum: 5,
    language: 'English',
    subject: 'EVS',
    textbookTitle: 'Our Wondrous World (Class 5)',
    hindiTextbookTitle: 'हमारा अद्भुत संसार (कक्षा 5)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'Water—The Essence of Life', { unit: 'Unit 1: Life Around Us', hindiTitle: 'जल—जीवन का आधार', topics: ['Freshwater & saltwater', 'Water cycle', 'Aquatic plants and animals', 'Water conservation'] }),
      ch(2, 'Journey of a River', { unit: 'Unit 1: Life Around Us', hindiTitle: 'नदी की यात्रा', topics: ['River origin & course', 'Dams', 'River pollution & conservation'] }),
      ch(3, 'The Mystery of Food', { unit: 'Unit 2: Health and Well-being', hindiTitle: 'भोजन का रहस्य', topics: ['Food spoilage & microbes', 'Food preservation', 'Digestion & dental health'] }),
      ch(4, 'Our School—A Happy Place', { unit: 'Unit 2: Health and Well-being', hindiTitle: 'हमारा विद्यालय—एक खुशहाल स्थान', topics: ['School community', 'Safety & cleanliness', 'Inclusive environment'] }),
      ch(5, 'Our Vibrant Country', { unit: 'Unit 3: Incredible India', hindiTitle: 'हमारा जीवंत देश', topics: ['National symbols', 'Cultural diversity', 'Indian states & heritage'] }),
      ch(6, 'Some Unique Places', { unit: 'Unit 3: Incredible India', hindiTitle: 'कुछ अनोखे स्थान', topics: ['Western Ghats', 'Islands & forests', 'Biodiversity & protected areas'] }),
      ch(7, 'Energy—How Things Work', { unit: 'Unit 4: Things Around Us', hindiTitle: 'ऊर्जा—चीज़ें कैसे काम करती हैं', topics: ['Sources of energy', 'Solar, wind & fuel energy', 'Saving energy'] }),
      ch(8, 'Clothes—How Things are Made', { unit: 'Unit 4: Things Around Us', hindiTitle: 'वस्त्र—चीज़ें कैसे बनती हैं', topics: ['Natural & synthetic fibres', 'Weaving & handloom', 'Indian textiles'] }),
      ch(9, 'Rhythms of Nature', { unit: 'Unit 5: Our Amazing Planet', hindiTitle: 'प्रकृति की लय', topics: ['Seasons in India', 'Day and night', 'Migration & natural cycles'] }),
      ch(10, 'Earth—Our Shared Home', { unit: 'Unit 5: Our Amazing Planet', hindiTitle: 'पृथ्वी—हमारा साझा घर', topics: ['Interdependence', 'Caring for Earth', 'Sustainable living'] }),
    ],
  },

  // =========================================================================
  // CLASS 5 — CLASSIC / RATIONALISED EDITION
  // =========================================================================
  {
    id: 'classic-c5-en-english',
    edition: 'classic_rationalised',
    classNum: 5,
    language: 'English',
    subject: 'English',
    textbookTitle: 'Marigold (Class 5)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Ice-cream Man / Wonderful Waste!', { unit: 'Unit 1' }),
      ch(2, 'Teamwork / Flying Together', { unit: 'Unit 2' }),
      ch(3, 'My Shadow / Robinson Crusoe Discovers a Footprint', { unit: 'Unit 3' }),
      ch(4, 'Crying / My Elder Brother', { unit: 'Unit 4' }),
      ch(5, 'The Lazy Frog / Rip Van Winkle', { unit: 'Unit 5' }),
      ch(6, 'Class Discussion / The Talkative Barber', { unit: 'Unit 6' }),
      ch(7, "Topsy-turvy Land / Gulliver's Travels", { unit: 'Unit 7' }),
      ch(8, "Nobody's Friend / The Little Bully", { unit: 'Unit 8' }),
      ch(9, 'Sing a Song of People / Around the World', { unit: 'Unit 9' }),
      ch(10, 'Malu Bhalu / Who Will be Ningthou?', { unit: 'Unit 10' }),
    ],
  },
  {
    id: 'classic-c5-hi-hindi',
    edition: 'classic_rationalised',
    classNum: 5,
    language: 'Hindi',
    subject: 'Hindi',
    textbookTitle: 'रिमझिम (कक्षा 5)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'राख की रस्सी'),
      ch(2, 'फ़सलों के त्योहार'),
      ch(3, 'खिलौनेवाला'),
      ch(4, 'नन्हा फ़नकार'),
      ch(5, 'जहाँ चाह वहाँ राह'),
      ch(6, 'चिट्ठी का सफ़र'),
      ch(7, 'डाकिए की कहानी, कँवरसिंह की ज़ुबानी'),
      ch(8, 'वे दिन भी क्या दिन थे'),
      ch(9, 'एक माँ की बेबसी'),
      ch(10, 'एक दिन की बादशाहत'),
      ch(11, 'चावल की रोटियाँ'),
      ch(12, 'गुरु और चेला'),
      ch(13, 'स्वामी की दादी'),
      ch(14, 'बाघ आया उस रात'),
      ch(15, 'बिशन की दिलेरी'),
      ch(16, 'पानी रे पानी'),
      ch(17, 'छोटी-सी हमारी नदी'),
      ch(18, 'चुनौती हिमालय की'),
    ],
  },
  {
    id: 'classic-c5-en-maths',
    edition: 'classic_rationalised',
    classNum: 5,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Math-Magic (Class 5)',
    hindiTextbookTitle: 'गणित का जादू (कक्षा 5)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'The Fish Tale', { hindiTitle: 'मछली उछली' }),
      ch(2, 'Shapes and Angles', { hindiTitle: 'आकृतियाँ और कोण' }),
      ch(3, 'How Many Squares?', { hindiTitle: 'कितने वर्ग?' }),
      ch(4, 'Parts and Wholes', { hindiTitle: 'हिस्से और पूरे' }),
      ch(5, 'Does it Look the Same?', { hindiTitle: 'क्या यह एक जैसा दिखता है?' }),
      ch(6, "Be My Multiple, I'll be Your Factor", { hindiTitle: 'मैं तेरा गुणनखंड, गुणज तू मेरा' }),
      ch(7, 'Can You See the Pattern?', { hindiTitle: 'क्या तुम्हें पैटर्न दिखा?' }),
      ch(8, 'Mapping Your Way', { hindiTitle: 'नक्शा' }),
      ch(9, 'Boxes and Sketches', { hindiTitle: 'डिब्बे और स्कैच' }),
      ch(10, 'Tenths and Hundredths', { hindiTitle: 'दसवाँ और सौवाँ भाग' }),
      ch(11, 'Area and its Boundary', { hindiTitle: 'क्षेत्रफल और घेरा' }),
      ch(12, 'Smart Charts', { hindiTitle: 'स्मार्ट चार्ट' }),
      ch(13, 'Ways to Multiply and Divide', { hindiTitle: 'गुणा और भाग के तरीके' }),
      ch(14, 'How Big? How Heavy?', { hindiTitle: 'कितना बड़ा? कितना भारी?' }),
    ],
  },
  {
    id: 'classic-c5-en-evs',
    edition: 'classic_rationalised',
    classNum: 5,
    language: 'English',
    subject: 'EVS',
    textbookTitle: 'Looking Around (Class 5)',
    hindiTextbookTitle: 'आस-पास (कक्षा 5)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Super Senses', { hindiTitle: 'कैसे पहचाना चींटी ने दोस्त को?', topics: ['Animal senses (smell, sight, hearing)', 'Tigers, ants, dogs, birds, sloth', 'Endangered animals & national parks'] }),
      ch(2, "A Snake Charmer's Story", { hindiTitle: 'कहानी सँपेरों की', topics: ['Kalbeliyas', 'Poisonous & non-poisonous snakes in India', 'Wildlife Protection Act'] }),
      ch(3, 'From Tasting to Digesting', { hindiTitle: 'चखने से पचने तक', topics: ['Taste buds on tongue', 'Digestion process', 'Dr. Beaumont & Martin', 'Glucose & proper food'] }),
      ch(4, 'Mangoes Round the Year', { hindiTitle: 'खाएँ आम बारहों महीने!', topics: ['Food spoilage', 'Mamidi Tandra (Aam Papad)', 'Food preservation methods'] }),
      ch(5, 'Seeds and Seeds', { hindiTitle: 'बीज, बीज, बीज', topics: ['Seed germination', 'Seed dispersal', 'Pitcher plant', 'Velcro story & plants from other countries'] }),
      ch(6, 'Every Drop Counts', { hindiTitle: 'बूँद-बूँद, दरिया-दरिया...', topics: ['Ghadsisar lake', 'Stepwells (Baolis)', 'Rainwater harvesting', 'Tarun Bharat Sangh'] }),
      ch(7, 'Experiments with Water', { hindiTitle: 'पानी के प्रयोग', topics: ['Floating and sinking', 'Dead Sea', 'Soluble & insoluble substances', 'Dandi March & evaporation'] }),
      ch(8, 'A Treat for Mosquitoes', { hindiTitle: 'मच्छरों की दावत?', topics: ['Malaria & Ronald Ross', 'Anaemia & iron-rich foods', 'Preventing mosquito breeding'] }),
      ch(9, 'Up You Go!', { hindiTitle: 'डायरी : कमर सीधी, ऊपर चढ़ो!', topics: ['Mountaineering', 'Nehru Institute of Mountaineering', 'Bachendri Pal', 'Team leadership'] }),
      ch(10, 'Walls Tell Stories', { hindiTitle: 'बोलती इमारतें', topics: ['Golconda Fort', 'Bastions & fort architecture', 'Water arrangements & heritage preservation'] }),
      ch(11, 'Sunita in Space', { hindiTitle: 'सुनीता अंतरिक्ष में', topics: ['Sunita Williams', 'Gravity in space', 'Earth from space', 'Stars, moon & globe'] }),
      ch(12, 'What if it Finishes...?', { hindiTitle: 'खत्म हो जाए तो...?', topics: ['Petroleum & fossil fuels', 'Renewable energy', 'Saving fuel & reducing pollution'] }),
      ch(13, 'A Shelter so High!', { hindiTitle: 'बसेरा ऊँचाई पर', topics: ['Ladakh cold desert', 'Changpa tribe & Rebo tents', 'Pashmina shawls', 'Srinagar houseboats'] }),
      ch(14, 'When the Earth Shook!', { hindiTitle: 'जब धरती काँपी', topics: ['Bhuj earthquake (2001)', 'Earthquake safety', 'Disaster relief & community help'] }),
      ch(15, 'Blow Hot, Blow Cold', { hindiTitle: 'उसी से ठंडा उसी से गरम', topics: ['Dr. Zakir Husain story', 'Warm & cool breath', 'Air expansion & musical instruments'] }),
      ch(16, 'Who will do this Work?', { hindiTitle: 'कौन करेगा यह काम?', topics: ['Dignity of labour', 'Mahatma Gandhi & Sabarmati Ashram', 'Dr. B. R. Ambedkar'] }),
      ch(17, 'Across the Wall', { hindiTitle: 'फाँद ली दीवार', topics: ['Gender equality in sports', 'Nagpada Basketball Association', 'Team spirit'] }),
      ch(18, 'No Place for Us?', { hindiTitle: 'जाएँ तो जाएँ कहाँ', topics: ['Displacement due to dams', 'Jatryabhai & Khedi village', 'Migration to cities'] }),
      ch(19, "A Seed Tells a Farmer's Story", { hindiTitle: 'किसानों की कहानी – बीज की ज़ुबानी', topics: ['Traditional vs modern farming', 'Bajra seed journey', 'Organic compost & earthworms'] }),
      ch(20, 'Whose Forests?', { hindiTitle: 'किसके जंगल?', topics: ['Suryamani & Torang', 'Jharkhand forest rights', 'Right to Forest Act 2007', 'Jhoom farming in Mizoram'] }),
      ch(21, 'Like Father, Like Daughter', { hindiTitle: 'किसकी झलक? किसकी छाप?', topics: ['Inherited traits vs acquired habits', 'Identical twins', 'Gregor Mendel & pea plants', 'Polio awareness'] }),
      ch(22, 'On the Move Again', { hindiTitle: 'फिर चला काफ़िला', topics: ['Seasonal migration', 'Sugarcane farmers', 'Impact on children’s education'] }),
    ],
  },

  // =========================================================================
  // CLASS 6 — NEW NCF-SE EDITION
  // =========================================================================
  {
    id: 'ncf-c6-en-maths',
    edition: 'ncf_2024',
    classNum: 6,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Ganita Prakash (Class 6)',
    hindiTextbookTitle: 'गणित प्रकाश (कक्षा 6)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'Patterns in Mathematics', { hindiTitle: 'गणित में पैटर्न' }),
      ch(2, 'Lines and Angles', { hindiTitle: 'रेखाएँ और कोण' }),
      ch(3, 'Number Play', { hindiTitle: 'संख्याओं का खेल' }),
      ch(4, 'Data Handling and Presentation', { hindiTitle: 'आँकड़ों का प्रबंधन और प्रस्तुति' }),
      ch(5, 'Prime Time', { hindiTitle: 'अभाज्य समय' }),
      ch(6, 'Perimeter and Area', { hindiTitle: 'परिमाप और क्षेत्रफल' }),
      ch(7, 'Fractions', { hindiTitle: 'भिन्न' }),
      ch(8, 'Playing with Constructions', { hindiTitle: 'रचनाओं के साथ खेलना' }),
      ch(9, 'Symmetry', { hindiTitle: 'सममिति' }),
      ch(10, 'The Other Side of Zero', { hindiTitle: 'शून्य के दूसरी ओर' }),
    ],
  },
  {
    id: 'ncf-c6-en-science',
    edition: 'ncf_2024',
    classNum: 6,
    language: 'English',
    subject: 'Science',
    textbookTitle: 'Curiosity (Class 6)',
    hindiTextbookTitle: 'जिज्ञासा (कक्षा 6)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'The Wonderful World of Science', { hindiTitle: 'विज्ञान की अद्भुत दुनिया' }),
      ch(2, 'Diversity in the Living World', { hindiTitle: 'सजीव जगत में विविधता' }),
      ch(3, 'Mindful Eating: A Path to a Healthy Body', { hindiTitle: 'उचित आहार: स्वस्थ शरीर का आधार' }),
      ch(4, 'Exploring Magnets', { hindiTitle: 'चुंबकों को जानें' }),
      ch(5, 'Measurement of Length and Motion', { hindiTitle: 'लंबाई एवं गति का मापन' }),
      ch(6, 'Materials Around Us', { hindiTitle: 'हमारे आस-पास की सामग्री' }),
      ch(7, 'Temperature and its Measurement', { hindiTitle: 'ताप एवं उसका मापन' }),
      ch(8, 'A Journey through States of Water', { hindiTitle: 'जल की विविध अवस्थाओं की यात्रा' }),
      ch(9, 'Methods of Separation in Everyday Life', { hindiTitle: 'दैनिक जीवन में पृथक्करण विधियाँ' }),
      ch(10, 'Living Creatures: Exploring their Characteristics', { hindiTitle: 'सजीव: विशेषताओं का अन्वेषण' }),
      ch(11, "Nature's Treasures", { hindiTitle: 'प्रकृति के अमूल्य उपहार' }),
      ch(12, 'Beyond Earth', { hindiTitle: 'पृथ्वी से परे' }),
    ],
  },
  {
    id: 'ncf-c6-en-sst',
    edition: 'ncf_2024',
    classNum: 6,
    language: 'English',
    subject: 'Social Science',
    textbookTitle: 'Exploring Society: India and Beyond (Class 6)',
    hindiTextbookTitle: 'समाज का अध्ययन: भारत और उसके आगे (कक्षा 6)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'Locating Places on the Earth', { unit: 'Theme A: India and the World – Land and the People' }),
      ch(2, 'Oceans and Continents', { unit: 'Theme A: India and the World – Land and the People' }),
      ch(3, 'Landforms and Life', { unit: 'Theme A: India and the World – Land and the People' }),
      ch(4, 'Timeline and Sources of History', { unit: 'Theme B: Tapestry of the Past' }),
      ch(5, 'India, That Is Bharat', { unit: 'Theme B: Tapestry of the Past' }),
      ch(6, 'The Beginnings of Indian Civilisation', { unit: 'Theme B: Tapestry of the Past' }),
      ch(7, "India's Cultural Roots", { unit: 'Theme C: Our Cultural Heritage and Knowledge Traditions' }),
      ch(8, "Unity in Diversity, or 'Many in the One'", { unit: 'Theme C: Our Cultural Heritage and Knowledge Traditions' }),
      ch(9, 'Family and Community', { unit: 'Theme D: Governance and Democracy' }),
      ch(10, 'Grassroots Democracy — Part 1: Governance', { unit: 'Theme D: Governance and Democracy' }),
      ch(11, 'Grassroots Democracy — Part 2: Local Government in Rural Areas', { unit: 'Theme D: Governance and Democracy' }),
      ch(12, 'Grassroots Democracy — Part 3: Local Government in Urban Areas', { unit: 'Theme D: Governance and Democracy' }),
      ch(13, 'The Value of Work', { unit: 'Theme E: Economic Life Around Us' }),
      ch(14, 'Economic Activities Around Us', { unit: 'Theme E: Economic Life Around Us' }),
    ],
  },

  // =========================================================================
  // CLASS 6 — CLASSIC / RATIONALISED EDITION
  // =========================================================================
  {
    id: 'classic-c6-en-english',
    edition: 'classic_rationalised',
    classNum: 6,
    language: 'English',
    subject: 'English',
    textbookTitle: 'Honeysuckle (Class 6)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, "Who Did Patrick's Homework? / A House, A Home"),
      ch(2, 'How the Dog Found Himself a New Master! / The Kite'),
      ch(3, "Taro's Reward / The Quarrel"),
      ch(4, 'An Indian-American Woman in Space: Kalpana Chawla / Beauty'),
      ch(5, 'A Different Kind of School / Where Do All the Teachers Go?'),
      ch(6, 'Who I Am / The Wonderful Words'),
      ch(7, 'Fair Play / Vocation'),
      ch(8, 'The Banyan Tree'),
    ],
  },
  {
    id: 'classic-c6-hi-hindi',
    edition: 'classic_rationalised',
    classNum: 6,
    language: 'Hindi',
    subject: 'Hindi',
    textbookTitle: 'वसंत भाग 1 (कक्षा 6)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'वह चिड़िया जो'),
      ch(2, 'बचपन'),
      ch(3, 'नादान दोस्त'),
      ch(4, 'चाँद से थोड़ी-सी गप्पें'),
      ch(5, 'साथी हाथ बढ़ाना'),
      ch(6, 'ऐसे-ऐसे'),
      ch(7, 'टिकट-अलबम'),
      ch(8, 'झाँसी की रानी'),
      ch(9, 'जो देखकर भी नहीं देखते'),
      ch(10, 'संसार पुस्तक है'),
      ch(11, 'मैं सबसे छोटी होऊँ'),
      ch(12, 'लोकगीत'),
      ch(13, 'नौकर'),
      ch(14, 'वन के मार्ग में'),
    ],
  },
  {
    id: 'classic-c6-en-maths',
    edition: 'classic_rationalised',
    classNum: 6,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Mathematics (Class 6)',
    hindiTextbookTitle: 'गणित (कक्षा 6)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Knowing Our Numbers', { hindiTitle: 'अपनी संख्याओं की जानकारी' }),
      ch(2, 'Whole Numbers', { hindiTitle: 'पूर्ण संख्याएँ' }),
      ch(3, 'Playing with Numbers', { hindiTitle: 'संख्याओं के साथ खेलना' }),
      ch(4, 'Basic Geometrical Ideas', { hindiTitle: 'आधारभूत ज्यामितीय अवधारणाएँ' }),
      ch(5, 'Understanding Elementary Shapes', { hindiTitle: 'प्रारंभिक आकारों को समझना' }),
      ch(6, 'Integers', { hindiTitle: 'पूर्णांक' }),
      ch(7, 'Fractions', { hindiTitle: 'भिन्न' }),
      ch(8, 'Decimals', { hindiTitle: 'दशमलव' }),
      ch(9, 'Data Handling', { hindiTitle: 'आँकड़ों का प्रबंधन' }),
      ch(10, 'Mensuration', { hindiTitle: 'क्षेत्रमिति' }),
      ch(11, 'Algebra', { hindiTitle: 'बीजगणित' }),
      ch(12, 'Ratio and Proportion', { hindiTitle: 'अनुपात और समानुपात' }),
    ],
  },
  {
    id: 'classic-c6-en-science',
    edition: 'classic_rationalised',
    classNum: 6,
    language: 'English',
    subject: 'Science',
    textbookTitle: 'Science (Class 6)',
    hindiTextbookTitle: 'विज्ञान (कक्षा 6)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Components of Food', { hindiTitle: 'भोजन के घटक' }),
      ch(2, 'Sorting Materials into Groups', { hindiTitle: 'वस्तुओं के समूह बनाना' }),
      ch(3, 'Separation of Substances', { hindiTitle: 'पदार्थों का पृथक्करण' }),
      ch(4, 'Getting to Know Plants', { hindiTitle: 'पौधों को जानिए' }),
      ch(5, 'Body Movements', { hindiTitle: 'शरीर में गति' }),
      ch(6, 'The Living Organisms — Characteristics and Habitats', { hindiTitle: 'सजीव — विशेषताएँ एवं आवास' }),
      ch(7, 'Motion and Measurement of Distances', { hindiTitle: 'गति एवं दूरियों का मापन' }),
      ch(8, 'Light, Shadows and Reflections', { hindiTitle: 'प्रकाश — छायाएँ एवं परावर्तन' }),
      ch(9, 'Electricity and Circuits', { hindiTitle: 'विद्युत तथा परिपथ' }),
      ch(10, 'Fun with Magnets', { hindiTitle: 'चुंबकों द्वारा मनोरंजन' }),
      ch(11, 'Air Around Us', { hindiTitle: 'हमारे चारों ओर वायु' }),
    ],
  },
  {
    id: 'classic-c6-en-sst',
    edition: 'classic_rationalised',
    classNum: 6,
    language: 'English',
    subject: 'Social Science',
    textbookTitle: 'History, Geography & Civics (Class 6)',
    hindiTextbookTitle: 'सामाजिक विज्ञान (कक्षा 6)',
    syllabusYear: 'Rationalised',
    chapters: [
      // History: Our Pasts I
      ch(1, 'Introduction: What, Where, How and When?', { bookPart: 'History: Our Pasts – I', hindiTitle: 'क्या, कब, कहाँ और कैसे?' }),
      ch(2, 'From Hunting–Gathering to Growing Food', { bookPart: 'History: Our Pasts – I', hindiTitle: 'आखेट–खाद्य संग्रह से भोजन उत्पादन तक' }),
      ch(3, 'In the Earliest Cities', { bookPart: 'History: Our Pasts – I', hindiTitle: 'आरंभिक नगर' }),
      ch(4, 'What Books and Burials Tell Us', { bookPart: 'History: Our Pasts – I', hindiTitle: 'क्या बताती हैं हमें किताबें और कब्रें' }),
      ch(5, 'Kingdoms, Kings and an Early Republic', { bookPart: 'History: Our Pasts – I', hindiTitle: 'राज्य, राजा और एक प्राचीन गणराज्य' }),
      ch(6, 'New Questions and Ideas', { bookPart: 'History: Our Pasts – I', hindiTitle: 'नए प्रश्न नए विचार' }),
      ch(7, 'From a Kingdom to an Empire', { bookPart: 'History: Our Pasts – I', hindiTitle: 'राज्य से साम्राज्य' }),
      ch(8, 'Villages, Towns and Trade', { bookPart: 'History: Our Pasts – I', hindiTitle: 'गाँव, शहर और व्यापार' }),
      ch(9, 'New Empires and Kingdoms', { bookPart: 'History: Our Pasts – I', hindiTitle: 'नए साम्राज्य और राज्य' }),
      ch(10, 'Buildings, Paintings and Books', { bookPart: 'History: Our Pasts – I', hindiTitle: 'इमारतें, चित्र तथा किताबें' }),
      // Geography: The Earth Our Habitat
      ch(11, 'The Earth in the Solar System', { bookPart: 'Geography: The Earth Our Habitat', hindiTitle: 'सौरमंडल में पृथ्वी' }),
      ch(12, 'Globe: Latitudes and Longitudes', { bookPart: 'Geography: The Earth Our Habitat', hindiTitle: 'ग्लोब : अक्षांश एवं देशांतर' }),
      ch(13, 'Motions of the Earth', { bookPart: 'Geography: The Earth Our Habitat', hindiTitle: 'पृथ्वी की गतियाँ' }),
      ch(14, 'Maps', { bookPart: 'Geography: The Earth Our Habitat', hindiTitle: 'मानचित्र' }),
      ch(15, 'Major Domains of the Earth', { bookPart: 'Geography: The Earth Our Habitat', hindiTitle: 'पृथ्वी के प्रमुख परिमंडल' }),
      ch(16, 'Our Country — India', { bookPart: 'Geography: The Earth Our Habitat', hindiTitle: 'हमारा देश : भारत' }),
      // Civics: Social and Political Life I
      ch(17, 'Understanding Diversity', { bookPart: 'Civics: Social and Political Life – I', hindiTitle: 'विविधता की समझ' }),
      ch(18, 'Diversity and Discrimination', { bookPart: 'Civics: Social and Political Life – I', hindiTitle: 'विविधता एवं भेदभाव' }),
      ch(19, 'What is Government?', { bookPart: 'Civics: Social and Political Life – I', hindiTitle: 'सरकार क्या है?' }),
      ch(20, 'Panchayati Raj', { bookPart: 'Civics: Social and Political Life – I', hindiTitle: 'पंचायती राज' }),
      ch(21, 'Rural Administration', { bookPart: 'Civics: Social and Political Life – I', hindiTitle: 'गाँव का प्रशासन' }),
      ch(22, 'Urban Administration', { bookPart: 'Civics: Social and Political Life – I', hindiTitle: 'नगर प्रशासन' }),
      ch(23, 'Rural Livelihoods', { bookPart: 'Civics: Social and Political Life – I', hindiTitle: 'ग्रामीण क्षेत्र में आजीविका' }),
      ch(24, 'Urban Livelihoods', { bookPart: 'Civics: Social and Political Life – I', hindiTitle: 'शहरी क्षेत्र में आजीविका' }),
    ],
  },
  {
    id: 'classic-c6-sa-sanskrit',
    edition: 'classic_rationalised',
    classNum: 6,
    language: 'Sanskrit',
    subject: 'Sanskrit',
    textbookTitle: 'रुचिरा प्रथम भागः (Ruchira Part 1 — Class 6)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'शब्दपरिचयः – I'),
      ch(2, 'शब्दपरिचयः – II'),
      ch(3, 'शब्दपरिचयः – III'),
      ch(4, 'विद्यालयः'),
      ch(5, 'वृक्षाः'),
      ch(6, 'समुद्रतटः'),
      ch(7, 'बकस्य प्रतीकारः'),
      ch(8, 'सूक्तिस्तबकः'),
      ch(9, 'क्रीडास्पर्धा'),
      ch(10, 'कृषिकाः कर्मवीराः'),
      ch(11, 'दशमः त्वम् असि'),
      ch(12, 'विमानयानं रचयाम'),
      ch(13, 'अहह आः च'),
    ],
  },

  // =========================================================================
  // CLASS 7 — NEW NCF-SE EDITION
  // =========================================================================
  {
    id: 'ncf-c7-en-science',
    edition: 'ncf_2024',
    classNum: 7,
    language: 'English',
    subject: 'Science',
    textbookTitle: 'Curiosity (Class 7)',
    hindiTextbookTitle: 'जिज्ञासा (कक्षा 7)',
    syllabusYear: '2024–27',
    chapters: [
      ch(1, 'The Ever-Evolving World of Science'),
      ch(2, 'Exploring Substances: Acidic, Basic, and Neutral'),
      ch(3, 'Electricity: Circuits and their Components'),
      ch(4, 'The World of Metals and Non-metals'),
      ch(5, 'Changes Around Us: Physical and Chemical'),
      ch(6, 'Adolescence: A Stage of Growth and Change'),
      ch(7, 'Heat Transfer in Nature'),
      ch(8, 'Measurement of Time and Motion'),
      ch(9, 'Life Processes in Animals'),
      ch(10, 'Life Processes in Plants'),
      ch(11, 'Light: Shadows and Reflections'),
      ch(12, 'Earth, Moon, and the Sun'),
    ],
  },

  // =========================================================================
  // CLASS 7 — CLASSIC / RATIONALISED EDITION
  // =========================================================================
  {
    id: 'classic-c7-en-english',
    edition: 'classic_rationalised',
    classNum: 7,
    language: 'English',
    subject: 'English',
    textbookTitle: 'Honeycomb (Class 7)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Three Questions / The Squirrel'),
      ch(2, 'A Gift of Chappals / The Rebel'),
      ch(3, 'Gopal and the Hilsa Fish / The Shed'),
      ch(4, 'The Ashes That Made Trees Bloom / Chivvy'),
      ch(5, 'Quality / Trees'),
      ch(6, 'Expert Detectives / Mystery of the Talking Fan'),
      ch(7, 'The Invention of Vita-Wonk / Dad and the Cat and the Tree'),
      ch(8, 'A Homage to Our Brave Soldiers / Meadow Surprises'),
    ],
  },
  {
    id: 'classic-c7-hi-hindi',
    edition: 'classic_rationalised',
    classNum: 7,
    language: 'Hindi',
    subject: 'Hindi',
    textbookTitle: 'वसंत भाग 2 (कक्षा 7)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'हम पंछी उन्मुक्त गगन के'),
      ch(2, 'हिमालय की बेटियाँ'),
      ch(3, 'कठपुतली'),
      ch(4, 'मिठाईवाला'),
      ch(5, 'पापा खो गए'),
      ch(6, 'शाम – एक किसान'),
      ch(7, 'अपूर्व अनुभव'),
      ch(8, 'रहीम के दोहे'),
      ch(9, 'एक तिनका'),
      ch(10, 'खानपान की बदलती तस्वीर'),
      ch(11, 'नीलकंठ'),
      ch(12, 'भोर और बरखा'),
      ch(13, 'वीर कुँवर सिंह'),
      ch(14, 'संघर्ष के कारण मैं तुनुकमिज़ाज हो गया : धनराज'),
      ch(15, 'आश्रम का अनुमानित व्यय'),
    ],
  },
  {
    id: 'classic-c7-en-maths',
    edition: 'classic_rationalised',
    classNum: 7,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Mathematics (Class 7)',
    hindiTextbookTitle: 'गणित (कक्षा 7)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Integers', { hindiTitle: 'पूर्णांक' }),
      ch(2, 'Fractions and Decimals', { hindiTitle: 'भिन्न एवं दशमलव' }),
      ch(3, 'Data Handling', { hindiTitle: 'आँकड़ों का प्रबंधन' }),
      ch(4, 'Simple Equations', { hindiTitle: 'सरल समीकरण' }),
      ch(5, 'Lines and Angles', { hindiTitle: 'रेखा एवं कोण' }),
      ch(6, 'The Triangle and its Properties', { hindiTitle: 'त्रिभुज और उसके गुण' }),
      ch(7, 'Comparing Quantities', { hindiTitle: 'राशियों की तुलना' }),
      ch(8, 'Rational Numbers', { hindiTitle: 'परिमेय संख्याएँ' }),
      ch(9, 'Perimeter and Area', { hindiTitle: 'परिमाप और क्षेत्रफल' }),
      ch(10, 'Algebraic Expressions', { hindiTitle: 'बीजीय व्यंजक' }),
      ch(11, 'Exponents and Powers', { hindiTitle: 'घातांक और घात' }),
      ch(12, 'Symmetry', { hindiTitle: 'सममिति' }),
      ch(13, 'Visualising Solid Shapes', { hindiTitle: 'ठोस आकारों का चित्रण' }),
    ],
  },
  {
    id: 'classic-c7-en-science',
    edition: 'classic_rationalised',
    classNum: 7,
    language: 'English',
    subject: 'Science',
    textbookTitle: 'Science (Class 7)',
    hindiTextbookTitle: 'विज्ञान (कक्षा 7)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Nutrition in Plants', { hindiTitle: 'पादपों में पोषण' }),
      ch(2, 'Nutrition in Animals', { hindiTitle: 'प्राणियों में पोषण' }),
      ch(3, 'Heat', { hindiTitle: 'ऊष्मा' }),
      ch(4, 'Acids, Bases and Salts', { hindiTitle: 'अम्ल, क्षारक और लवण' }),
      ch(5, 'Physical and Chemical Changes', { hindiTitle: 'भौतिक एवं रासायनिक परिवर्तन' }),
      ch(6, 'Respiration in Organisms', { hindiTitle: 'जीवों में श्वसन' }),
      ch(7, 'Transportation in Animals and Plants', { hindiTitle: 'जंतुओं और पादप में परिवहन' }),
      ch(8, 'Reproduction in Plants', { hindiTitle: 'पादप में जनन' }),
      ch(9, 'Motion and Time', { hindiTitle: 'गति एवं समय' }),
      ch(10, 'Electric Current and its Effects', { hindiTitle: 'विद्युत धारा और इसके प्रभाव' }),
      ch(11, 'Light', { hindiTitle: 'प्रकाश' }),
      ch(12, 'Forests: Our Lifeline', { hindiTitle: 'वन : हमारी जीवन रेखा' }),
      ch(13, 'Wastewater Story', { hindiTitle: 'अपशिष्ट जल की कहानी' }),
    ],
  },
  {
    id: 'classic-c7-en-sst',
    edition: 'classic_rationalised',
    classNum: 7,
    language: 'English',
    subject: 'Social Science',
    textbookTitle: 'History, Geography & Civics (Class 7)',
    hindiTextbookTitle: 'सामाजिक विज्ञान (कक्षा 7)',
    syllabusYear: 'Rationalised',
    chapters: [
      // History: Our Pasts II
      ch(1, 'Introduction: Tracing Changes through a Thousand Years', { bookPart: 'History: Our Pasts – II', hindiTitle: 'हज़ार वर्षों के दौरान हुए परिवर्तनों की पड़ताल' }),
      ch(2, 'Kings and Kingdoms', { bookPart: 'History: Our Pasts – II', hindiTitle: 'राजा और उनके राज्य' }),
      ch(3, 'Delhi: 12th to 15th Century', { bookPart: 'History: Our Pasts – II', hindiTitle: 'दिल्ली : बारहवीं से पंद्रहवीं शताब्दी' }),
      ch(4, 'The Mughals (16th to 17th Century)', { bookPart: 'History: Our Pasts – II', hindiTitle: 'मुग़ल (सोलहवीं से सत्रहवीं शताब्दी)' }),
      ch(5, 'Tribes, Nomads and Settled Communities', { bookPart: 'History: Our Pasts – II', hindiTitle: 'जनजातियाँ, खानाबदोश और एक जगह बसे हुए समुदाय' }),
      ch(6, 'Devotional Paths to the Divine', { bookPart: 'History: Our Pasts – II', hindiTitle: 'ईश्वर से अनुराग' }),
      ch(7, 'The Making of Regional Cultures', { bookPart: 'History: Our Pasts – II', hindiTitle: 'क्षेत्रीय संस्कृतियों का निर्माण' }),
      ch(8, 'Eighteenth-Century Political Formations', { bookPart: 'History: Our Pasts – II', hindiTitle: 'अठारहवीं शताब्दी में नए राजनितिक गठन' }),
      // Geography: Our Environment
      ch(9, 'Environment', { bookPart: 'Geography: Our Environment', hindiTitle: 'पर्यावरण' }),
      ch(10, 'Inside Our Earth', { bookPart: 'Geography: Our Environment', hindiTitle: 'हमारी पृथ्वी के अंदर' }),
      ch(11, 'Our Changing Earth', { bookPart: 'Geography: Our Environment', hindiTitle: 'हमारी बदलती पृथ्वी' }),
      ch(12, 'Air', { bookPart: 'Geography: Our Environment', hindiTitle: 'वायु' }),
      ch(13, 'Water', { bookPart: 'Geography: Our Environment', hindiTitle: 'जल' }),
      ch(14, 'Human Environment Interactions — The Tropical and the Subtropical Region', { bookPart: 'Geography: Our Environment', hindiTitle: 'मानव-पर्यावरण अन्योन्यक्रिया : उष्णकटिबंधीय एवं उपोष्ण प्रदेश' }),
      ch(15, 'Life in the Deserts', { bookPart: 'Geography: Our Environment', hindiTitle: 'रेगिस्तान में जीवन' }),
      // Civics: Social and Political Life II
      ch(16, 'On Equality', { bookPart: 'Civics: Social and Political Life – II', hindiTitle: 'समानता' }),
      ch(17, 'Role of the Government in Health', { bookPart: 'Civics: Social and Political Life – II', hindiTitle: 'स्वास्थ्य में सरकार की भूमिका' }),
      ch(18, 'How the State Government Works', { bookPart: 'Civics: Social and Political Life – II', hindiTitle: 'राज्य शासन कैसे काम करता है' }),
      ch(19, 'Growing up as Boys and Girls', { bookPart: 'Civics: Social and Political Life – II', hindiTitle: 'लड़के और लड़कियों के रूप में बड़ा होना' }),
      ch(20, 'Women Change the World', { bookPart: 'Civics: Social and Political Life – II', hindiTitle: 'औरतों ने बदली दुनिया' }),
      ch(21, 'Understanding Media', { bookPart: 'Civics: Social and Political Life – II', hindiTitle: 'संचार माध्यमों को समझना' }),
      ch(22, 'Markets Around Us', { bookPart: 'Civics: Social and Political Life – II', hindiTitle: 'हमारे आस-पास के बाज़ार' }),
      ch(23, 'A Shirt in the Market', { bookPart: 'Civics: Social and Political Life – II', hindiTitle: 'बाज़ार में एक कमीज़' }),
    ],
  },
  {
    id: 'classic-c7-sa-sanskrit',
    edition: 'classic_rationalised',
    classNum: 7,
    language: 'Sanskrit',
    subject: 'Sanskrit',
    textbookTitle: 'रुचिरा द्वितीय भागः (Ruchira Part 2 — Class 7)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'सुभाषितानि'),
      ch(2, 'दुर्बुद्धिः विनश्यति'),
      ch(3, 'स्वावलम्बनम्'),
      ch(4, 'पण्डिता रमाबाई'),
      ch(5, 'सदाचारः'),
      ch(6, 'सङ्कल्पः सिद्धिदायकः'),
      ch(7, 'त्रिवर्णः ध्वजः'),
      ch(8, 'अहमपि विद्यालयं गमिष्यामि'),
      ch(9, 'विश्वबन्धुत्वम्'),
      ch(10, 'समवायो हि दुर्जयः'),
      ch(11, 'विद्याधनम्'),
      ch(12, 'अमृतं संस्कृतम्'),
      ch(13, 'लालनगीतम्'),
    ],
  },

  // =========================================================================
  // CLASS 8 — NEW NCF-SE EDITION
  // =========================================================================
  {
    id: 'ncf-c8-en-maths',
    edition: 'ncf_2024',
    classNum: 8,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Ganita Prakash Part 1 & 2 (Class 8)',
    hindiTextbookTitle: 'गणित प्रकाश भाग 1 व 2 (कक्षा 8)',
    syllabusYear: '2025–27',
    chapters: [
      ch(1, 'A Square and A Cube', { bookPart: 'Part 1' }),
      ch(2, 'Power Play', { bookPart: 'Part 1' }),
      ch(3, 'A Story of Numbers', { bookPart: 'Part 1' }),
      ch(4, 'Quadrilaterals', { bookPart: 'Part 1' }),
      ch(5, 'Number Play', { bookPart: 'Part 1' }),
      ch(6, 'We Distribute, Yet Things Multiply', { bookPart: 'Part 1' }),
      ch(7, 'Proportional Reasoning – 1', { bookPart: 'Part 1' }),
      ch(8, 'Fractions in Disguise', { bookPart: 'Part 2' }),
      ch(9, 'The Baudhayana-Pythagoras Theorem', { bookPart: 'Part 2' }),
      ch(10, 'Proportional Reasoning – 2', { bookPart: 'Part 2' }),
      ch(11, 'Exploring Some Geometric Themes', { bookPart: 'Part 2' }),
      ch(12, 'Tales by Dots and Lines', { bookPart: 'Part 2' }),
      ch(13, 'Algebra Play', { bookPart: 'Part 2' }),
      ch(14, 'Area', { bookPart: 'Part 2' }),
    ],
  },
  {
    id: 'ncf-c8-en-science',
    edition: 'ncf_2024',
    classNum: 8,
    language: 'English',
    subject: 'Science',
    textbookTitle: 'Curiosity (Class 8)',
    hindiTextbookTitle: 'जिज्ञासा (कक्षा 8)',
    syllabusYear: '2025–27',
    chapters: [
      ch(1, 'Exploring the Investigative World of Science'),
      ch(2, 'The Invisible Living World: Beyond Our Naked Eye'),
      ch(3, 'Health: The Ultimate Treasure'),
      ch(4, 'Electricity: Magnetic and Heating Effects'),
      ch(5, 'Exploring Forces'),
      ch(6, 'Pressure, Winds, Storms, and Cyclones'),
      ch(7, 'Particulate Nature of Matter'),
      ch(8, 'Nature of Matter: Elements, Compounds, and Mixtures'),
      ch(9, 'The Amazing World of Solutes, Solvents, and Solutions'),
      ch(10, 'Light: Mirrors and Lenses'),
      ch(11, 'Keeping Time with the Skies'),
      ch(12, 'How Nature Works in Harmony'),
      ch(13, 'Our Home: Earth, a Unique Life Sustaining Planet'),
    ],
  },

  // =========================================================================
  // CLASS 8 — CLASSIC / RATIONALISED EDITION
  // =========================================================================
  {
    id: 'classic-c8-en-english',
    edition: 'classic_rationalised',
    classNum: 8,
    language: 'English',
    subject: 'English',
    textbookTitle: 'Honeydew (Class 8)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'The Best Christmas Present in the World / The Ant and the Cricket'),
      ch(2, 'The Tsunami / Geography Lesson'),
      ch(3, 'Glimpses of the Past'),
      ch(4, "Bepin Choudhury's Lapse of Memory / The Last Bargain"),
      ch(5, 'The Summit Within / The School Boy'),
      ch(6, "This is Jody's Fawn"),
      ch(7, 'A Visit to Cambridge'),
      ch(8, 'A Short Monsoon Diary / On the Grasshopper and Cricket'),
    ],
  },
  {
    id: 'classic-c8-hi-hindi',
    edition: 'classic_rationalised',
    classNum: 8,
    language: 'Hindi',
    subject: 'Hindi',
    textbookTitle: 'वसंत भाग 3 (कक्षा 8)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'लाख की चूड़ियाँ'),
      ch(2, 'बस की यात्रा'),
      ch(3, 'दीवानों की हस्ती'),
      ch(4, 'भगवान के डाकिए'),
      ch(5, 'क्या निराश हुआ जाए'),
      ch(6, 'यह सबसे कठिन समय नहीं'),
      ch(7, 'कबीर की साखियाँ'),
      ch(8, 'सुदामा चरित'),
      ch(9, 'जहाँ पहिया है'),
      ch(10, 'अकबरी लोटा'),
      ch(11, 'सूर के पद'),
      ch(12, 'पानी की कहानी'),
      ch(13, 'बाज़ और साँप'),
    ],
  },
  {
    id: 'classic-c8-en-maths',
    edition: 'classic_rationalised',
    classNum: 8,
    language: 'English',
    subject: 'Mathematics',
    textbookTitle: 'Mathematics (Class 8)',
    hindiTextbookTitle: 'गणित (कक्षा 8)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Rational Numbers', { hindiTitle: 'परिमेय संख्याएँ' }),
      ch(2, 'Linear Equations in One Variable', { hindiTitle: 'एक चर वाले रैखिक समीकरण' }),
      ch(3, 'Understanding Quadrilaterals', { hindiTitle: 'चतुर्भुजों को समझना' }),
      ch(4, 'Data Handling', { hindiTitle: 'आँकड़ों का प्रबंधन' }),
      ch(5, 'Squares and Square Roots', { hindiTitle: 'वर्ग और वर्गमूल' }),
      ch(6, 'Cubes and Cube Roots', { hindiTitle: 'घन और घनमूल' }),
      ch(7, 'Comparing Quantities', { hindiTitle: 'राशियों की तुलना' }),
      ch(8, 'Algebraic Expressions and Identities', { hindiTitle: 'बीजीय व्यंजक एवं सर्वसमिकाएँ' }),
      ch(9, 'Mensuration', { hindiTitle: 'क्षेत्रमिति' }),
      ch(10, 'Exponents and Powers', { hindiTitle: 'घातांक और घात' }),
      ch(11, 'Direct and Inverse Proportions', { hindiTitle: 'सीधा और प्रतिलोम समानुपात' }),
      ch(12, 'Factorisation', { hindiTitle: 'गुणनखंडन' }),
      ch(13, 'Introduction to Graphs', { hindiTitle: 'आलेखों से परिचय' }),
    ],
  },
  {
    id: 'classic-c8-en-science',
    edition: 'classic_rationalised',
    classNum: 8,
    language: 'English',
    subject: 'Science',
    textbookTitle: 'Science (Class 8)',
    hindiTextbookTitle: 'विज्ञान (कक्षा 8)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'Crop Production and Management', { hindiTitle: 'फ़सल उत्पादन एवं प्रबंध' }),
      ch(2, 'Microorganisms: Friend and Foe', { hindiTitle: 'सूक्ष्मजीव : मित्र एवं शत्रु' }),
      ch(3, 'Coal and Petroleum', { hindiTitle: 'कोयला और पेट्रोलियम' }),
      ch(4, 'Combustion and Flame', { hindiTitle: 'दहन और ज्वाला' }),
      ch(5, 'Conservation of Plants and Animals', { hindiTitle: 'पौधे एवं जंतुओं का संरक्षण' }),
      ch(6, 'Reproduction in Animals', { hindiTitle: 'जंतुओं में जनन' }),
      ch(7, 'Reaching the Age of Adolescence', { hindiTitle: 'किशोरावस्था की ओर' }),
      ch(8, 'Force and Pressure', { hindiTitle: 'बल तथा दाब' }),
      ch(9, 'Friction', { hindiTitle: 'घर्षण' }),
      ch(10, 'Sound', { hindiTitle: 'ध्वनि' }),
      ch(11, 'Chemical Effects of Electric Current', { hindiTitle: 'विद्युत धारा के रासायनिक प्रभाव' }),
      ch(12, 'Some Natural Phenomena', { hindiTitle: 'कुछ प्राकृतिक परिघटनाएँ' }),
      ch(13, 'Light', { hindiTitle: 'प्रकाश' }),
    ],
  },
  {
    id: 'classic-c8-en-sst',
    edition: 'classic_rationalised',
    classNum: 8,
    language: 'English',
    subject: 'Social Science',
    textbookTitle: 'History, Geography & Civics (Class 8)',
    hindiTextbookTitle: 'सामाजिक विज्ञान (कक्षा 8)',
    syllabusYear: 'Rationalised',
    chapters: [
      // History: Our Pasts III
      ch(1, 'Introduction: How, When and Where', { bookPart: 'History: Our Pasts – III', hindiTitle: 'कैसे, कब और कहाँ' }),
      ch(2, 'From Trade to Territory: The Company Establishes Power', { bookPart: 'History: Our Pasts – III', hindiTitle: 'व्यापार से साम्राज्य तक कंपनी की सत्ता स्थापित होती है' }),
      ch(3, 'Ruling the Countryside', { bookPart: 'History: Our Pasts – III', hindiTitle: 'ग्रामीण क्षेत्र पर शासन चलाना' }),
      ch(4, 'Tribals, Dikus and the Vision of a Golden Age', { bookPart: 'History: Our Pasts – III', hindiTitle: 'आदिवासी, दीकु और एक स्वर्ण युग की कल्पना' }),
      ch(5, 'When People Rebel: 1857 and After', { bookPart: 'History: Our Pasts – III', hindiTitle: 'जब जनता बग़ावत करती है (1857 और उसके बाद)' }),
      ch(6, 'Civilising the “Native”, Educating the Nation', { bookPart: 'History: Our Pasts – III', hindiTitle: '“देशी जनता” को सभ्य बनाना राष्ट्र को शिक्षित करना' }),
      ch(7, 'Women, Caste and Reform', { bookPart: 'History: Our Pasts – III', hindiTitle: 'महिलाएँ, जाति एवं सुधार' }),
      ch(8, 'The Making of the National Movement: 1870s–1947', { bookPart: 'History: Our Pasts – III', hindiTitle: 'राष्ट्रीय आंदोलन का संघटन : 1870 के दशक से 1947 तक' }),
      // Geography: Resources and Development
      ch(9, 'Resources', { bookPart: 'Geography: Resources and Development', hindiTitle: 'संसाधन' }),
      ch(10, 'Land, Soil, Water, Natural Vegetation and Wildlife Resources', { bookPart: 'Geography: Resources and Development', hindiTitle: 'भूमि, मृदा, जल, प्राकृतिक वनस्पति और वन्य जीवन संसाधन' }),
      ch(11, 'Agriculture', { bookPart: 'Geography: Resources and Development', hindiTitle: 'कृषि' }),
      ch(12, 'Industries', { bookPart: 'Geography: Resources and Development', hindiTitle: 'उद्योग' }),
      ch(13, 'Human Resources', { bookPart: 'Geography: Resources and Development', hindiTitle: 'मानव संसाधन' }),
      // Civics: Social and Political Life III
      ch(14, 'The Indian Constitution', { bookPart: 'Civics: Social and Political Life – III', hindiTitle: 'भारतीय संविधान' }),
      ch(15, 'Understanding Secularism', { bookPart: 'Civics: Social and Political Life – III', hindiTitle: 'धर्मनिरपेक्षता की समझ' }),
      ch(16, 'Parliament and the Making of Laws', { bookPart: 'Civics: Social and Political Life – III', hindiTitle: 'संसद तथा कानूनों का निर्माण' }),
      ch(17, 'Judiciary', { bookPart: 'Civics: Social and Political Life – III', hindiTitle: 'न्यायपालिका' }),
      ch(18, 'Understanding Marginalisation', { bookPart: 'Civics: Social and Political Life – III', hindiTitle: 'हाशियाकरण की समझ' }),
      ch(19, 'Confronting Marginalisation', { bookPart: 'Civics: Social and Political Life – III', hindiTitle: 'हाशियाकरण से निपटना' }),
      ch(20, 'Public Facilities', { bookPart: 'Civics: Social and Political Life – III', hindiTitle: 'जनसुविधाएँ' }),
      ch(21, 'Law and Social Justice', { bookPart: 'Civics: Social and Political Life – III', hindiTitle: 'कानून और सामाजिक न्याय' }),
    ],
  },
  {
    id: 'classic-c8-sa-sanskrit',
    edition: 'classic_rationalised',
    classNum: 8,
    language: 'Sanskrit',
    subject: 'Sanskrit',
    textbookTitle: 'रुचिरा तृतीय भागः (Ruchira Part 3 — Class 8)',
    syllabusYear: 'Rationalised',
    chapters: [
      ch(1, 'सुभाषितानि'),
      ch(2, 'बिलस्य वाणी न कदापि मे श्रुता'),
      ch(3, 'डिजीभारतम्'),
      ch(4, 'सदैव पुरतो निधेहि चरणम्'),
      ch(5, 'कण्टकेनैव कण्टकम्'),
      ch(6, 'गृहं शून्यं सुतां विना'),
      ch(7, 'भारतजनताऽहम्'),
      ch(8, 'संसारसागरस्य नायकाः'),
      ch(9, 'सप्तभगिन्यः'),
      ch(10, 'नीतिनवनीतम्'),
      ch(11, 'सावित्री बाई फुले'),
      ch(12, 'कः रक्षति कः रक्षितः'),
      ch(13, 'क्षितौ राजते भारतस्वर्णभूमिः'),
      ch(14, 'आर्यभटः'),
    ],
  },
];

/**
 * Helper: Return textbooks accessible for a given (classNum, language, edition).
 * Note:
 * - For Hindi medium students:
 *   - Subject "Hindi" uses Hindi textbooks (Rimjhim / Vasant).
 *   - Subject "Mathematics", "EVS", "Science", "Social Science" automatically map to their
 *     Hindi-medium NCERT equivalents (same NCERT chapters, displaying hindiTitle + hindiTextbookTitle!).
 * - For English medium students:
 *   - English, Mathematics, EVS (3–5), Science (6–8), Social Science (6–8), plus Hindi & Sanskrit
 *     are selectable cleanly!
 * - If 'ncf_2024' is selected and a subject doesn't yet have a verified NCF entry in our catalog,
 *   we also surface the Classic Rationalised textbook clearly tagged with its edition so teachers
 *   never hit a dead end AND always see exact textbook provenance (never invented chapters).
 */
export function getCurriculumSummary() {
  const totalTextbooks = NCERT_TEXTBOOKS.length;
  const totalChapters = NCERT_TEXTBOOKS.reduce((sum, b) => sum + b.chapters.length, 0);
  return {
    classes: [1, 2, 3, 4, 5, 6, 7, 8],
    editions: EDITIONS,
    languages: LANGUAGES,
    totalTextbooks,
    totalChapters,
  };
}

export function getSubjectsForSelection({ classNum, language = 'English', edition = 'classic_rationalised' }) {
  const c = Number(classNum);
  const subjectsMap = new Map();

  // Which subjects apply to each class in NCERT
  const expectedSubjects =
    c <= 2
      ? ['English', 'Hindi', 'Mathematics']
      : c <= 5
        ? ['English', 'Hindi', 'Mathematics', 'EVS']
        : ['English', 'Hindi', 'Mathematics', 'Science', 'Social Science', 'Sanskrit'];

  for (const subj of expectedSubjects) {
    // Filter language compatibility for pure language subjects if Sanskrit chosen
    if (language === 'Sanskrit' && subj !== 'Sanskrit') continue;

    // Look for exact edition match first, then fallback to classic_rationalised (clearly labeled!)
    let book = NCERT_TEXTBOOKS.find(
      (b) => b.classNum === c && b.subject === subj && b.edition === edition
    );
    let fallbackEdition = false;

    if (!book && edition === 'ncf_2024') {
      book = NCERT_TEXTBOOKS.find(
        (b) => b.classNum === c && b.subject === subj && b.edition === 'classic_rationalised'
      );
      if (book) fallbackEdition = true;
    }

    if (!book) continue;

    const displayBookTitle =
      language === 'Hindi' && book.hindiTextbookTitle
        ? `${book.hindiTextbookTitle} (${book.textbookTitle})`
        : book.textbookTitle;

    subjectsMap.set(subj, {
      subject: subj,
      textbookId: book.id,
      textbookTitle: displayBookTitle,
      edition: book.edition,
      editionLabel: EDITIONS.find((e) => e.id === book.edition)?.shortName || book.edition,
      isFallbackFromRequestedEdition: fallbackEdition,
      syllabusYear: book.syllabusYear,
      chapterCount: book.chapters.length,
    });
  }

  return Array.from(subjectsMap.values());
}

export function getChaptersForSelection({ classNum, language = 'English', subject, edition = 'classic_rationalised' }) {
  const c = Number(classNum);

  let book = NCERT_TEXTBOOKS.find(
    (b) => b.classNum === c && b.subject === subject && b.edition === edition
  );
  let fallbackEdition = false;

  if (!book && edition === 'ncf_2024') {
    book = NCERT_TEXTBOOKS.find(
      (b) => b.classNum === c && b.subject === subject && b.edition === 'classic_rationalised'
    );
    if (book) fallbackEdition = true;
  }

  if (!book) {
    return {
      found: false,
      message: `No verified NCERT textbook found for Class ${c} ${subject} (${language}). You can upload chapter photos using "Upload Your Chapter".`,
      chapters: [],
    };
  }

  // Also check if an alternate edition exists for this Class + Subject so user can switch!
  const alternateEditions = NCERT_TEXTBOOKS.filter(
    (b) => b.classNum === c && b.subject === subject
  ).map((b) => ({
    edition: b.edition,
    editionName: EDITIONS.find((e) => e.id === b.edition)?.name || b.edition,
    textbookTitle:
      language === 'Hindi' && b.hindiTextbookTitle ? b.hindiTextbookTitle : b.textbookTitle,
    chapterCount: b.chapters.length,
  }));

  const chapters = book.chapters.map((item) => ({
    ...item,
    displayTitle:
      language === 'Hindi' && item.hindiTitle
        ? `${item.hindiTitle} (${item.title})`
        : item.title,
  }));

  return {
    found: true,
    textbookId: book.id,
    textbookTitle:
      language === 'Hindi' && book.hindiTextbookTitle
        ? `${book.hindiTextbookTitle} (${book.textbookTitle})`
        : book.textbookTitle,
    edition: book.edition,
    editionName: EDITIONS.find((e) => e.id === book.edition)?.name || book.edition,
    isFallbackFromRequestedEdition: fallbackEdition,
    syllabusYear: book.syllabusYear,
    alternateEditions,
    chapters,
  };
}
