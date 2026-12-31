type NamePool = { first: readonly string[]; last: readonly string[] };

const POOLS: Record<string, NamePool> = {
  british: {
    first: ["Jim", "James", "Jack", "Harry", "Oliver", "George", "Charlie", "Alfie", "Arthur", "Freddie", "Thomas", "Henry", "Archie", "Finley", "Lewis", "Callum", "Jamie", "Rhys", "Dylan", "Ewan", "Owen", "Niall", "Ciaran", "Declan", "Aidan", "Sean", "Conor", "Liam", "Elliot", "Noah", "Mason", "Reece"],
    last: ["Smith", "Jones", "Taylor", "Brown", "Wilson", "Evans", "Thomas", "Davies", "Morgan", "Hughes", "Campbell", "Fraser", "MacLeod", "McKenzie", "Kelly", "Murphy", "O'Sullivan", "Clarke", "Bennett", "Shaw", "Fletcher", "Turner", "Walker", "Roberts", "Murray", "Reid", "Pritchard", "O'Neill", "Cunningham", "McCarthy", "Doyle", "Griffiths"],
  },
  french: {
    first: ["Hugo", "Louis", "Jules", "Gabriel", "Raphaël", "Arthur", "Noah", "Nathan", "Enzo", "Mathis", "Théo", "Antoine", "Lucas", "Maxime", "Adrien", "Bastien", "Yanis", "Rayan", "Ibrahim", "Kylian", "Ethan", "Sacha"],
    last: ["Martin", "Bernard", "Dubois", "Thomas", "Robert", "Richard", "Petit", "Durand", "Leroy", "Moreau", "Simon", "Laurent", "Lefebvre", "Michel", "Garcia", "David", "Bertrand", "Roux", "Vincent", "Fournier", "Lambert", "Fontaine"],
  },
  belgian: {
    first: ["Noah", "Milan", "Arthur", "Victor", "Lucas", "Louis", "Liam", "Mathis", "Jules", "Nathan", "Matteo", "Lars", "Bram", "Daan", "Mats", "Rune", "Thibaut", "Nicolas", "Hugo", "Simon"],
    last: ["Peeters", "Janssens", "Maes", "Jacobs", "Mertens", "Willems", "Claes", "Goossens", "Wouters", "De Smet", "Dubois", "Lambert", "Martin", "Leclercq", "Renard", "Dumont", "Leroy", "Vermeulen", "De Wilde", "Vandenberghe"],
  },
  spanish: {
    first: ["Hugo", "Mateo", "Martín", "Leo", "Lucas", "Daniel", "Pablo", "Alejandro", "Álvaro", "Adrián", "Sergio", "Diego", "Iker", "Marco", "Javier", "Andrés", "Nicolás", "Rafael", "Enzo", "Gonzalo", "Jaime", "Iván"],
    last: ["García", "Martínez", "López", "Sánchez", "Pérez", "Gómez", "Fernández", "Díaz", "Romero", "Navarro", "Ruiz", "Alonso", "Torres", "Ramírez", "Gil", "Moreno", "Vega", "Molina", "Ortega", "Castro", "Herrera", "Serrano"],
  },
  portuguese: {
    first: ["Hugo", "João", "Gonçalo", "Diogo", "Tiago", "Rafael", "Miguel", "Matheus", "Francisco", "Afonso", "Rodrigo", "Tomás", "Duarte", "André", "Bruno", "Nuno", "Pedro", "Guilherme", "Fábio", "Renato", "Vítor", "Lucas"],
    last: ["Almeida", "Silva", "Santos", "Ferreira", "Pereira", "Costa", "Oliveira", "Rodrigues", "Martins", "Sousa", "Gomes", "Ribeiro", "Carvalho", "Lopes", "Fernandes", "Mendes", "Teixeira", "Moreira", "Correia", "Azevedo", "Barbosa", "da Silva"],
  },
  brazilian: {
    first: ["Hugo", "João", "Gabriel", "Pedro", "Matheus", "Rafael", "Lucas", "Guilherme", "Vinícius", "Caio", "Enzo", "Felipe", "Bruno", "Thiago", "André", "Davi", "Leonardo", "Vitor", "Igor", "Rodrigo", "Renan", "Diego"],
    last: ["Silva", "Santos", "Oliveira", "Souza", "Pereira", "Costa", "Almeida", "Ferreira", "Rodrigues", "Lima", "Gomes", "Ribeiro", "Carvalho", "Martins", "Araújo", "Barbosa", "Nascimento", "Mendes", "Moreira", "Teixeira", "da Silva", "dos Santos"],
  },
  italian: {
    first: ["Lorenzo", "Leonardo", "Alessandro", "Matteo", "Riccardo", "Tommaso", "Gabriele", "Andrea", "Federico", "Davide", "Marco", "Luca", "Giovanni", "Niccolò", "Filippo", "Simone", "Edoardo", "Pietro", "Antonio", "Enrico", "Diego", "Michele"],
    last: ["Rossi", "Russo", "Ferrari", "Esposito", "Bianchi", "Romano", "Colombo", "Ricci", "Marino", "Greco", "Bruno", "Gallo", "Conti", "De Luca", "Costa", "Giordano", "Mancini", "Lombardi", "Barbieri", "Moretti", "Fontana", "Rinaldi"],
  },
  germanic: {
    first: ["Lukas", "Leon", "Finn", "Noah", "Elias", "Paul", "Jonas", "Felix", "Ben", "Maximilian", "Moritz", "Anton", "Julian", "Florian", "Niklas", "Timo", "Jan", "Mats", "Emil", "Linus", "Tobias", "Alexander"],
    last: ["Müller", "Schmidt", "Schneider", "Fischer", "Weber", "Meyer", "Wagner", "Becker", "Schulz", "Hoffmann", "Schäfer", "Koch", "Bauer", "Richter", "Klein", "Wolf", "Schröder", "Neumann", "Zimmermann", "Hartmann", "Krüger", "Vogel"],
  },
  dutch: {
    first: ["Daan", "Sem", "Milan", "Lars", "Luuk", "Jesse", "Bram", "Finn", "Mees", "Noud", "Thijs", "Ruben", "Sven", "Joris", "Wout", "Timo", "Hugo", "Liam", "Tijn", "Stijn"],
    last: ["De Jong", "Jansen", "De Vries", "Van den Berg", "Bakker", "Visser", "Smit", "Meijer", "De Boer", "Mulder", "De Groot", "Bos", "Vos", "Peters", "Hendriks", "Dekker", "Van Dijk", "Van Leeuwen", "Willems", "Kuipers"],
  },
  nordic: {
    first: ["Erik", "Oscar", "Elias", "William", "Noah", "Isak", "Lucas", "Emil", "Oliver", "Anton", "Axel", "Viktor", "Magnus", "Sander", "Henrik", "Oskar", "Mikkel", "Anders", "Eirik", "Albin", "Johan", "Lars"],
    last: ["Andersson", "Johansson", "Karlsson", "Nilsson", "Eriksson", "Larsson", "Olsson", "Persson", "Svensson", "Gustafsson", "Lindberg", "Bergström", "Nielsen", "Hansen", "Johansen", "Larsen", "Olsen", "Virtanen", "Korhonen", "Mäkinen", "Hämäläinen", "Lehtinen"],
  },
  polish: {
    first: ["Jakub", "Antoni", "Jan", "Szymon", "Aleksander", "Franciszek", "Filip", "Mikołaj", "Wojciech", "Kacper", "Bartosz", "Mateusz", "Piotr", "Marek", "Tomasz", "Paweł", "Krzysztof", "Łukasz", "Dawid", "Igor"],
    last: ["Nowak", "Kowalski", "Wiśniewski", "Wójcik", "Kamiński", "Lewandowski", "Zieliński", "Szymański", "Woźniak", "Dąbrowski", "Kozłowski", "Jankowski", "Mazur", "Krawczyk", "Piotrowski", "Grabowski", "Pawłowski", "Michalski", "Król", "Wieczorek"],
  },
  slavic: {
    first: ["Aleksandr", "Dmytro", "Maksim", "Ivan", "Andrei", "Nikolai", "Artem", "Vladislav", "Mikhail", "Viktor", "Yaroslav", "Oleksii", "Sergei", "Denis", "Pavel", "Roman", "Bohdan", "Taras", "Ilya", "Ruslan", "Anton", "Kirill"],
    last: ["Ivanov", "Petrov", "Sidorov", "Smirnov", "Kuznetsov", "Popov", "Volkov", "Morozov", "Kovalenko", "Shevchenko", "Bondarenko", "Tkachenko", "Melnyk", "Koval", "Novak", "Horvat", "Marković", "Jovanović", "Petrović", "Kostić", "Hrytsenko", "Pavlenko"],
  },
  centralAsian: {
    first: ["Arman", "Timur", "Daniyar", "Ruslan", "Azamat", "Eldar", "Nursultan", "Bekzat", "Samat", "Aibek", "Rustam", "Jasur", "Sardor", "Behruz", "Farhod", "Temirlan", "Maksat", "Alisher"],
    last: ["Akhmetov", "Nurgaliyev", "Sadykov", "Kassymov", "Abdullayev", "Tursunov", "Karimov", "Rakhimov", "Iskakov", "Orazov", "Mambetov", "Bekov", "Yusupov", "Sultanov", "Kadyrov", "Aliyev", "Mirzaev", "Tulegenov"],
  },
  balkan: {
    first: ["Luka", "Marko", "Nikola", "Stefan", "Miloš", "Filip", "Ivan", "Andrej", "Petar", "Matej", "Dario", "Ante", "Josip", "Bojan", "Nemanja", "Vuk", "Dušan", "Emir", "Adnan", "Arben", "Dragan", "Goran"],
    last: ["Kovačević", "Jovanović", "Petrović", "Marković", "Nikolić", "Ilić", "Stojanović", "Popović", "Đorđević", "Babić", "Marić", "Horvat", "Kovač", "Novak", "Radić", "Hadžić", "Dimitrov", "Georgiev", "Berisha", "Krasniqi", "Delić", "Vuković"],
  },
  greek: {
    first: ["Giorgos", "Giannis", "Nikos", "Dimitris", "Kostas", "Andreas", "Vasilis", "Alexandros", "Petros", "Stavros", "Christos", "Marios", "Theodoros", "Ilias", "Pavlos", "Michalis", "Sotiris", "Manolis"],
    last: ["Papadopoulos", "Pappas", "Nikolaidis", "Georgiou", "Dimitriou", "Ioannou", "Vasilakis", "Kostas", "Antonopoulos", "Christodoulou", "Economou", "Theodorou", "Alexiou", "Samaras", "Kouris", "Lazaridis"],
  },
  hebrew: {
    first: ["Noam", "Eitan", "Ori", "Yonatan", "Itai", "Lior", "Ariel", "Ido", "Omer", "Daniel", "Nadav", "Yair", "Amit", "Erez", "Tal", "Shai", "Matan", "Barak"],
    last: ["Cohen", "Levi", "Mizrahi", "Peretz", "Biton", "Dahan", "Avraham", "Friedman", "Katz", "Azoulay", "Malka", "Dayan", "Shapiro", "Ben-David", "Halevi", "Weiss", "Amar", "Rosenberg"],
  },
  persian: {
    first: ["Arman", "Kian", "Amir", "Saman", "Soroush", "Mehrdad", "Navid", "Pouya", "Reza", "Mehdi", "Ali", "Milad", "Shayan", "Nima", "Farhad", "Amin", "Dariush", "Omid"],
    last: ["Mohammadi", "Hosseini", "Ahmadi", "Karimi", "Moradi", "Jafari", "Rahimi", "Mousavi", "Ebrahimi", "Nouri", "Azizi", "Sadeghi", "Gholami", "Khalili", "Yousefi", "Shirazi", "Rostami", "Farhadi"],
  },
  turkish: {
    first: ["Mehmet", "Yusuf", "Emir", "Kerem", "Arda", "Eren", "Mert", "Can", "Burak", "Cem", "Kaan", "Murat", "Deniz", "Oğuz", "Barış", "Hakan", "Ali", "Onur", "İsmail", "Serkan"],
    last: ["Yılmaz", "Kaya", "Demir", "Şahin", "Çelik", "Yıldız", "Yıldırım", "Öztürk", "Aydın", "Özdemir", "Arslan", "Doğan", "Kılıç", "Aslan", "Çetin", "Kara", "Koç", "Kurt", "Özkan", "Polat"],
  },
  arab: {
    first: ["Youssef", "Omar", "Adam", "Amir", "Karim", "Rayan", "Hamza", "Mehdi", "Yassine", "Ibrahim", "Samir", "Nabil", "Anas", "Bilal", "Tariq", "Zayd", "Khalid", "Ismail", "Faris", "Ali", "Mohamed", "Hassan"],
    last: ["Haddad", "Mansour", "Benali", "El Amrani", "Bennani", "Alaoui", "Boukari", "Trabelsi", "Mansouri", "Khalil", "Rahmani", "Hussein", "Saleh", "Farouk", "Nasser", "Abdullah", "Said", "Mahmoud", "Fathi", "Salah", "Diop", "Traoré"],
  },
  westAfrican: {
    first: ["Kofi", "Kwame", "Kojo", "Yaw", "Chinedu", "Emeka", "Obinna", "Tunde", "Ayo", "Olu", "Ade", "Ibrahim", "Moussa", "Cheikh", "Amadou", "Sadio", "Ismaël", "Yaya", "Sekou", "Boubacar", "Samuel", "Daniel"],
    last: ["Mensah", "Owusu", "Boateng", "Osei", "Addo", "Agyemang", "Okafor", "Okoye", "Adeyemi", "Bello", "Balogun", "Diallo", "Diop", "Ndiaye", "Traoré", "Konaté", "Keita", "Camara", "Sow", "Diarra", "Toure", "Onyeka"],
  },
  eastAfrican: {
    first: ["Brian", "Kevin", "Michael", "Victor", "Ezekiel", "Otieno", "Joseph", "Abdi", "Mohamed", "Yonas", "Dawit", "Tesfaye", "Samuel", "Daniel", "John", "Peter", "Baraka", "Juma", "Hassan", "Fiston"],
    last: ["Otieno", "Mwangi", "Kamau", "Omondi", "Kipchoge", "Wanjala", "Mugisha", "Niyonzima", "Tesfaye", "Bekele", "Abebe", "Mekonnen", "Mwakalinga", "Mushi", "Ndlovu", "Mahlangu", "Dlamini", "Mokoena", "Nkosi", "Mthembu"],
  },
  southAfrican: {
    first: ["Lukhanyo", "Sipho", "Thabo", "Sibusiso", "Bongani", "Themba", "Lwazi", "Mandla", "Kabelo", "Tshepo", "Keegan", "Ruan", "Dylan", "Jaden", "Lesedi", "Karabo", "Tendai", "Tinashe"],
    last: ["Nkosi", "Dlamini", "Mokoena", "Mthembu", "Ndlovu", "Khumalo", "Zulu", "Mahlangu", "Van der Merwe", "Botha", "Naidoo", "Pillay", "Molefe", "Mabena", "Maseko", "Mahlangu", "Chirwa", "Moyo"],
  },
  southAsian: {
    first: ["Arjun", "Aarav", "Rohan", "Dev", "Kabir", "Ishaan", "Rahul", "Vikram", "Aditya", "Karan", "Imran", "Hamza", "Zain", "Bilal", "Farhan", "Rizwan", "Anik", "Ayan", "Sanjay", "Nikhil"],
    last: ["Sharma", "Patel", "Singh", "Kumar", "Reddy", "Nair", "Mehta", "Das", "Khan", "Malik", "Hussain", "Ahmed", "Chowdhury", "Rahman", "Hossain", "Perera", "Fernando", "Jayasinghe", "Gill", "Bose"],
  },
  japanese: {
    first: ["Haruto", "Yuto", "Sota", "Kaito", "Riku", "Ren", "Yuki", "Daichi", "Takumi", "Shota", "Kenta", "Hiroto", "Itsuki", "Ryota", "Tsubasa", "Keisuke", "Naoki", "Hayato", "Akira", "Shun"],
    last: ["Sato", "Suzuki", "Takahashi", "Tanaka", "Watanabe", "Ito", "Yamamoto", "Nakamura", "Kobayashi", "Kato", "Yoshida", "Yamada", "Sasaki", "Yamaguchi", "Matsumoto", "Inoue", "Kimura", "Hayashi", "Shimizu", "Mori"],
  },
  korean: {
    first: ["Min-jun", "Seo-jun", "Do-yun", "Ye-jun", "Si-woo", "Ji-ho", "Ha-jun", "Jun-ho", "Hyun-woo", "Seung-min", "Ji-hun", "Tae-yang", "Woo-jin", "Dong-hyun", "Joon", "Jae-min"],
    last: ["Kim", "Lee", "Park", "Choi", "Jung", "Kang", "Cho", "Yoon", "Jang", "Lim", "Han", "Shin", "Seo", "Kwon", "Hwang", "Ahn"],
  },
  chinese: {
    first: ["Wei", "Jun", "Hao", "Ming", "Jian", "Lei", "Tao", "Bo", "Chen", "Yifan", "Zhihao", "Haoran", "Yuchen", "Kai", "Guang", "Xiang"],
    last: ["Wang", "Li", "Zhang", "Liu", "Chen", "Yang", "Huang", "Zhao", "Wu", "Zhou", "Xu", "Sun", "Ma", "Zhu", "Hu", "Guo"],
  },
  southeastAsian: {
    first: ["Minh", "Quang", "Duc", "Anh", "Bao", "Thanh", "Somchai", "Niran", "Anan", "Chai", "Rizky", "Bima", "Dimas", "Agus", "Adi", "Putra", "Arif", "Fahmi", "Hafiz", "Aiman"],
    last: ["Nguyen", "Tran", "Le", "Pham", "Hoang", "Phan", "Vo", "Bui", "Chaiyaporn", "Srisai", "Prasetyo", "Santoso", "Wijaya", "Saputra", "Hidayat", "Lim", "Tan", "Ong", "Rahardjo", "Wibowo"],
  },
  latinAmerican: {
    first: ["Diego", "Mateo", "Santiago", "Sebastián", "Nicolás", "Gabriel", "Andrés", "Javier", "Emiliano", "Luis", "Carlos", "José", "Miguel", "Rafael", "Hugo", "Ángel", "Marco", "Esteban", "Fernando", "Jorge"],
    last: ["García", "Hernández", "López", "Martínez", "González", "Rodríguez", "Pérez", "Sánchez", "Ramírez", "Torres", "Flores", "Rivera", "Gómez", "Díaz", "Cruz", "Morales", "Vargas", "Castillo", "Rojas", "Mendoza"],
  },
  rioplatense: {
    first: ["Mateo", "Santiago", "Thiago", "Lautaro", "Benjamín", "Joaquín", "Franco", "Facundo", "Tomás", "Nicolás", "Agustín", "Valentín", "Emiliano", "Bruno", "Lucas", "Gonzalo", "Matías", "Nahuel", "Enzo", "Leandro"],
    last: ["González", "Rodríguez", "Gómez", "Fernández", "López", "Martínez", "Pérez", "Sosa", "Romero", "Díaz", "Alvarez", "Torres", "Benítez", "Acosta", "Medina", "Herrera", "Silva", "Pereira", "Aguirre", "Correa"],
  },
  northAmerican: {
    first: ["Jordan", "Cameron", "Mason", "Logan", "Ethan", "Liam", "Noah", "Caleb", "Wyatt", "Dylan", "Miles", "Austin", "Connor", "Tyler", "Jackson", "Evan", "Kai", "Andre", "Malik", "Javier"],
    last: ["Smith", "Johnson", "Brown", "Miller", "Davis", "Wilson", "Anderson", "Taylor", "Thomas", "Moore", "Jackson", "Martin", "Thompson", "White", "Harris", "Clark", "Lewis", "Walker", "Young", "Allen"],
  },
  oceanian: {
    first: ["Liam", "Oliver", "Jack", "Noah", "William", "Lucas", "Thomas", "Ethan", "Max", "Charlie", "Tama", "Wiremu", "Rangi", "Hemi", "Manu", "Iosefa", "Tavita", "Sione", "Jone", "Pita"],
    last: ["Smith", "Jones", "Williams", "Brown", "Wilson", "Taylor", "Martin", "Anderson", "Thompson", "Walker", "Ngata", "Rangi", "Tupu", "Sione", "Latu", "Tawake", "Nasilasila", "Katoa", "Taufa", "Mafi"],
  },
  international: {
    first: ["Alex", "Daniel", "Gabriel", "Leo", "Noah", "Samuel", "Adam", "David", "Elias", "Rafael", "Victor", "Milan", "Amir", "Felix", "Mateo", "Hugo"],
    last: ["Silva", "Martin", "Costa", "Garcia", "Khan", "Berg", "Rossi", "Novak", "Santos", "Meyer", "Diaz", "Andersson", "Moreau", "Kovac", "Mensah", "Clarke"],
  },
};

const LEGACY_FIRST_NAMES = new Set(["Ari", "Callum", "Dara", "Elliot", "Finlay", "Hugo", "Isaac", "Jude", "Kian", "Lewis", "Milan", "Noah", "Oscar", "Perry", "Rafi", "Sam", "Tariq", "Vinnie", "Wes", "Zain"]);
const LEGACY_LAST_NAMES = new Set(["Ainsley", "Bennett", "Clarke", "Doyle", "Ellery", "Fletcher", "Grady", "Haines", "Irwin", "Keane", "Lowry", "Marlow", "Noble", "Osei", "Pike", "Quinn", "Rowe", "Shaw", "Turner", "Vale"]);

const COUNTRY_GROUPS: Record<string, readonly string[]> = {
  british: ["England", "Scotland", "Wales", "Ireland", "Northern Ireland", "English", "Scottish", "Welsh", "Irish"],
  french: ["France", "Luxembourg", "Monaco"], belgian: ["Belgium"],
  spanish: ["Spain", "Andorra"], portuguese: ["Portugal", "Angola", "Mozambique", "Sao Tome and Principe", "Cabo Verde"], brazilian: ["Brazil"], italian: ["Italy", "San Marino", "Vatican City", "Malta"],
  germanic: ["Germany", "Austria", "Liechtenstein", "Switzerland"], dutch: ["Netherlands"],
  nordic: ["Denmark", "Finland", "Iceland", "Norway", "Sweden"], polish: ["Poland"],
  slavic: ["Russia", "Ukraine", "Belarus", "Czechia", "Slovakia", "Armenia", "Estonia", "Georgia", "Latvia", "Lithuania"],
  centralAsian: ["Kazakhstan", "Kyrgyzstan", "Mongolia", "Tajikistan", "Turkmenistan", "Uzbekistan"],
  balkan: ["Albania", "Bosnia and Herzegovina", "Bulgaria", "Croatia", "Kosovo", "Montenegro", "North Macedonia", "Serbia", "Slovenia", "Hungary", "Moldova", "Romania"],
  greek: ["Greece", "Cyprus"], turkish: ["Türkiye", "Azerbaijan"],
  hebrew: ["Israel"], persian: ["Iran"],
  arab: ["Algeria", "Bahrain", "Chad", "Comoros", "Djibouti", "Egypt", "Iraq", "Jordan", "Kuwait", "Lebanon", "Libya", "Mauritania", "Morocco", "Oman", "Palestine", "Qatar", "Saudi Arabia", "Somalia", "Sudan", "Syria", "Tunisia", "United Arab Emirates", "Yemen"],
  westAfrican: ["Benin", "Burkina Faso", "Cameroon", "Central African Republic", "Democratic Republic of the Congo", "Equatorial Guinea", "Gabon", "Gambia", "Ghana", "Guinea", "Guinea-Bissau", "Ivory Coast", "Liberia", "Mali", "Niger", "Nigeria", "Republic of the Congo", "Senegal", "Sierra Leone", "Togo"],
  eastAfrican: ["Burundi", "Eritrea", "Ethiopia", "Kenya", "Madagascar", "Malawi", "Mauritius", "Rwanda", "Seychelles", "South Sudan", "Tanzania", "Uganda", "Zambia", "Zimbabwe"],
  southAfrican: ["Botswana", "Eswatini", "Lesotho", "Namibia", "South Africa"],
  southAsian: ["Afghanistan", "Bangladesh", "Bhutan", "India", "Maldives", "Nepal", "Pakistan", "Sri Lanka"],
  japanese: ["Japan"], korean: ["North Korea", "South Korea"], chinese: ["China", "Taiwan"],
  southeastAsian: ["Brunei", "Cambodia", "Indonesia", "Laos", "Malaysia", "Myanmar", "Philippines", "Singapore", "Thailand", "Timor-Leste", "Vietnam"],
  latinAmerican: ["Belize", "Costa Rica", "Cuba", "Dominica", "Dominican Republic", "El Salvador", "Guatemala", "Haiti", "Honduras", "Mexico", "Nicaragua", "Panama", "Antigua and Barbuda", "Bahamas", "Barbados", "Grenada", "Jamaica", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Trinidad and Tobago", "Bolivia", "Colombia", "Ecuador", "Guyana", "Peru", "Suriname", "Venezuela"],
  rioplatense: ["Argentina", "Uruguay", "Chile", "Paraguay"],
  northAmerican: ["Canada", "United States"],
  oceanian: ["Australia", "Fiji", "Kiribati", "Marshall Islands", "Micronesia", "Nauru", "New Zealand", "Palau", "Papua New Guinea", "Samoa", "Solomon Islands", "Tonga", "Tuvalu", "Vanuatu"],
};

const GROUP_BY_COUNTRY = new Map(Object.entries(COUNTRY_GROUPS).flatMap(([group, countries]) => countries.map((country) => [country, group] as const)));

function poolFor(country: string): NamePool {
  const group = GROUP_BY_COUNTRY.get(country) ?? "international";
  return POOLS[group] ?? POOLS.international;
}

function rollIndex(roll: number, length: number) {
  const normalized = Number.isFinite(roll) ? Math.max(0, Math.min(0.999999999, roll)) : 0;
  return Math.floor(normalized * length);
}

export function getPlayerNameParts(nationality: string, firstRoll: number, lastRoll: number) {
  const pool = poolFor(nationality);
  return { first: pool.first[rollIndex(firstRoll, pool.first.length)], last: pool.last[rollIndex(lastRoll, pool.last.length)] };
}

export function hasLocalizedPlayerNamePool(nationality: string) {
  return GROUP_BY_COUNTRY.has(nationality);
}

/** Identifies names from the older generic career pool so saved careers can be localized once. */
export function isLegacyGeneratedPlayerName(name: string, playerId: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 2 && LEGACY_FIRST_NAMES.has(parts[0]) && LEGACY_LAST_NAMES.has(parts[1])) return true;
  return playerId.startsWith("world-") && parts.length >= 3 && /^[A-Z]+\.$/.test(parts[1]);
}

export function isPlayerNameCompatible(name: string, nationality: string) {
  const pool = poolFor(nationality);
  const parts = name.trim().split(/\s+/);
  const first = parts[0];
  const surnameParts = parts.slice(1);
  while (surnameParts.length > 1 && /^[A-Z]+\.$/.test(surnameParts[0])) surnameParts.shift();
  const surname = surnameParts.join(" ").replace(/\.$/, "");
  const group = GROUP_BY_COUNTRY.get(nationality) ?? "international";
  const allowed = [...pool.last, ...POOLS.international.last, ...(RELATED_NAME_GROUPS[group] ?? []).flatMap(key => POOLS[key]?.last ?? []), ...ALL_SURNAMES];
  return (pool.first.includes(first) || ALL_FIRST_NAMES.includes(first)) && (allowed.includes(surname) || allowed.includes(surnameParts.at(-1) ?? "")
    || surname.includes("-") && surname.split("-").every(part => allowed.includes(part) || ALL_SURNAMES.includes(part)));
}

const WORLD_SURNAME_POOLS = new Map<string, readonly string[]>();
const ALL_SURNAMES = [...new Set(Object.values(POOLS).flatMap(entry => entry.last))];
const ALL_FIRST_NAMES = [...new Set(Object.values(POOLS).flatMap(entry => entry.first))];
const WORLD_FIRST_POOLS = new Map<string, readonly string[]>();
const LOCAL_NAME_COUNTS = new Map<string, { first: number; last: number }>();
const RELATED_NAME_GROUPS: Record<string, string[]> = {
  latinAmerican: ["rioplatense"], rioplatense: ["latinAmerican"],
  northAmerican: ["british"], oceanian: ["northAmerican", "british"],
};
export function getWorldPlayerName(index: number, nationality: string) {
  const pool = poolFor(nationality);
  const group = GROUP_BY_COUNTRY.get(nationality) ?? "international";
  let surnames = WORLD_SURNAME_POOLS.get(group);
  if (!surnames) {
    surnames = [...new Set([...pool.last, ...(RELATED_NAME_GROUPS[group] ?? []).flatMap(key => POOLS[key]?.last ?? []), ...POOLS.international.last, ...ALL_SURNAMES])];
    WORLD_SURNAME_POOLS.set(group, surnames);
  }
  let firstNames = WORLD_FIRST_POOLS.get(group);
  if (!firstNames) {
    firstNames = [...new Set([...pool.first, ...ALL_FIRST_NAMES])];
    WORLD_FIRST_POOLS.set(group, firstNames);
  }
  let counts = LOCAL_NAME_COUNTS.get(group);
  if (!counts) {
    counts = { first: new Set(pool.first).size, last: new Set(pool.last).size };
    LOCAL_NAME_COUNTS.set(group, counts);
  }
  const localFirstCount = counts.first;
  const localLastCount = counts.last;
  const localCount = localFirstCount * localLastCount;
  if (group !== "british" && group !== "international") {
    if (index < localCount) return `${firstNames[index % localFirstCount]} ${surnames[Math.floor(index / localFirstCount)]}`;
    const mixed = Math.imul(index + 1, 0x45d9f3b) >>> 0;
    const first = firstNames[((mixed ^ (mixed >>> 16)) >>> 0) % localFirstCount];
    const last = surnames[(Math.imul(mixed ^ (mixed >>> 13), 0x27d4eb2d) >>> 0) % localLastCount];
    return `${first} ${last}`;
  }
  if (index < localCount) return `${firstNames[index % localFirstCount]} ${surnames[Math.floor(index / localFirstCount)]}`;
  const extra = index - localCount;
  const additionalFirstCount = firstNames.length - localFirstCount;
  const additionalLocalPairs = additionalFirstCount * localLastCount;
  if (extra < additionalLocalPairs) return `${firstNames[localFirstCount + extra % additionalFirstCount]} ${surnames[Math.floor(extra / additionalFirstCount)]}`;
  const remaining = extra - additionalLocalPairs;
  return `${firstNames[remaining % firstNames.length]} ${surnames[localLastCount + Math.floor(remaining / firstNames.length) % (surnames.length - localLastCount)]}`;
}

/** Older generated careers used middle initials to distinguish database entries. */
export function removeGeneratedMiddleInitials(name: string) {
  return name.replace(/^(\S+)\s+(?:[A-Z]{1,4}\.\s+)+/, "$1 ");
}
