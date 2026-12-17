export type CatalogSeedRow = readonly [
  topicCode: string,
  term: string,
  targetDefinition: string,
  baseMeaning: string,
  exampleTarget: string,
  exampleBase: string,
  metadata?: Record<string, unknown>
];

export const additionalEnRuWords = [
  // Travel
  [
    'travel',
    'itinerary',
    'a detailed plan for a journey',
    'план поездки',
    'Our itinerary includes three cities.',
    'Наш план поездки включает три города.'
  ],
  [
    'travel',
    'luggage',
    'bags and cases taken on a trip',
    'багаж',
    'Her luggage is already on the train.',
    'Её багаж уже в поезде.'
  ],
  [
    'travel',
    'destination',
    'the place to which someone is traveling',
    'место назначения',
    'Paris is our final destination.',
    'Париж — наше конечное место назначения.'
  ],
  [
    'travel',
    'accommodation',
    'a place where travelers stay',
    'жильё',
    'We found affordable accommodation near the center.',
    'Мы нашли недорогое жильё рядом с центром.'
  ],
  [
    'travel',
    'reservation',
    'an arrangement to keep a seat or room',
    'бронирование',
    'I confirmed the hotel reservation by email.',
    'Я подтвердил бронирование отеля по электронной почте.'
  ],
  [
    'travel',
    'passport',
    'an official document used for international travel',
    'паспорт',
    'Keep your passport in a safe place.',
    'Храните паспорт в безопасном месте.'
  ],
  [
    'travel',
    'customs',
    'the border service that checks goods and luggage',
    'таможня',
    'We went through customs quickly.',
    'Мы быстро прошли таможню.'
  ],
  [
    'travel',
    'platform',
    'the area where passengers board a train',
    'платформа',
    'The train leaves from platform six.',
    'Поезд отправляется с шестой платформы.'
  ],
  [
    'travel',
    'boarding pass',
    'a document that allows a passenger onto a flight',
    'посадочный талон',
    'Show your boarding pass at the gate.',
    'Покажите посадочный талон у выхода на посадку.'
  ],
  [
    'travel',
    'sightseeing',
    'visiting interesting places as a tourist',
    'осмотр достопримечательностей',
    'We spent the afternoon sightseeing.',
    'Мы провели день, осматривая достопримечательности.'
  ],
  [
    'travel',
    'journey',
    'the act of traveling from one place to another',
    'путешествие',
    'The journey took five hours.',
    'Путешествие заняло пять часов.'
  ],
  [
    'travel',
    'route',
    'the way from one place to another',
    'маршрут',
    'This route follows the coast.',
    'Этот маршрут проходит вдоль побережья.'
  ],
  [
    'travel',
    'delay',
    'a period of waiting caused by something being late',
    'задержка',
    'The flight delay lasted two hours.',
    'Задержка рейса длилась два часа.'
  ],
  [
    'travel',
    'transfer',
    'a change from one vehicle or flight to another',
    'пересадка',
    'We have a short transfer in Istanbul.',
    'У нас короткая пересадка в Стамбуле.'
  ],
  [
    'travel',
    'fare',
    'the money paid for a journey',
    'стоимость проезда',
    'The bus fare is paid to the driver.',
    'Стоимость проезда в автобусе оплачивается водителю.'
  ],
  [
    'travel',
    'guidebook',
    'a book containing information for travelers',
    'путеводитель',
    'The guidebook recommends a small museum.',
    'Путеводитель рекомендует небольшой музей.'
  ],
  [
    'travel',
    'hostel',
    'inexpensive accommodation with shared rooms',
    'хостел',
    'They stayed in a hostel near the station.',
    'Они остановились в хостеле рядом с вокзалом.'
  ],
  [
    'travel',
    'landmark',
    'a famous or easily recognized place',
    'достопримечательность',
    'The tower is the city’s best-known landmark.',
    'Башня — самая известная достопримечательность города.'
  ],
  [
    'travel',
    'excursion',
    'a short organized trip for pleasure',
    'экскурсия',
    'We booked an excursion to the old town.',
    'Мы заказали экскурсию в старый город.'
  ],
  [
    'travel',
    'arrival',
    'the act of reaching a place',
    'прибытие',
    'Our arrival is scheduled for the morning.',
    'Наше прибытие запланировано на утро.'
  ],

  // Daily Life
  [
    'daily-life',
    'routine',
    'the usual order of everyday activities',
    'распорядок',
    'Exercise is part of her morning routine.',
    'Упражнения входят в её утренний распорядок.'
  ],
  [
    'daily-life',
    'chores',
    'regular small jobs done at home',
    'домашние дела',
    'We share the household chores.',
    'Мы делим домашние дела.'
  ],
  [
    'daily-life',
    'laundry',
    'clothes and sheets that need washing',
    'стирка',
    'I do the laundry on Saturday.',
    'Я занимаюсь стиркой в субботу.'
  ],
  [
    'daily-life',
    'groceries',
    'food and household items bought regularly',
    'продукты',
    'She bought groceries after work.',
    'Она купила продукты после работы.'
  ],
  [
    'daily-life',
    'commute',
    'a regular journey between home and work',
    'дорога на работу',
    'My commute takes thirty minutes.',
    'Моя дорога на работу занимает тридцать минут.'
  ],
  [
    'daily-life',
    'household',
    'the people and activities connected with a home',
    'домашнее хозяйство',
    'The whole household eats dinner together.',
    'Всё домашнее хозяйство ужинает вместе.'
  ],
  [
    'daily-life',
    'schedule',
    'a plan showing when activities happen',
    'расписание',
    'My daily schedule is quite flexible.',
    'Моё ежедневное расписание довольно гибкое.'
  ],
  [
    'daily-life',
    'wake up',
    'to stop sleeping',
    'просыпаться',
    'I wake up before seven every day.',
    'Я просыпаюсь до семи каждый день.'
  ],
  [
    'daily-life',
    'tidy',
    'to make a place clean and organized',
    'прибирать',
    'Please tidy your room before dinner.',
    'Пожалуйста, прибери комнату перед ужином.'
  ],
  [
    'daily-life',
    'rent',
    'money paid regularly for using a home',
    'арендная плата',
    'The rent is due on Monday.',
    'Арендную плату нужно внести в понедельник.'
  ],
  [
    'daily-life',
    'utility bill',
    'a charge for electricity, water, or gas',
    'счёт за коммунальные услуги',
    'The utility bill arrived yesterday.',
    'Счёт за коммунальные услуги пришёл вчера.'
  ],
  [
    'daily-life',
    'appliance',
    'a machine used for a household task',
    'бытовой прибор',
    'This appliance uses very little electricity.',
    'Этот бытовой прибор потребляет мало электричества.'
  ],
  [
    'daily-life',
    'neighborhood',
    'the area around a person’s home',
    'район',
    'Our neighborhood is quiet at night.',
    'Наш район тихий по ночам.'
  ],
  [
    'daily-life',
    'roommate',
    'a person who shares a home or room',
    'сосед по комнате',
    'My roommate cooks dinner on Fridays.',
    'Мой сосед по комнате готовит ужин по пятницам.'
  ],
  [
    'daily-life',
    'balcony',
    'a platform projecting from an upper floor',
    'балкон',
    'We grow herbs on the balcony.',
    'Мы выращиваем зелень на балконе.'
  ],
  [
    'daily-life',
    'elevator',
    'a machine that carries people between floors',
    'лифт',
    'The elevator is on the ground floor.',
    'Лифт находится на первом этаже.'
  ],
  [
    'daily-life',
    'entrance',
    'a door or passage used to enter a place',
    'вход',
    'Meet me at the main entrance.',
    'Встреть меня у главного входа.'
  ],
  [
    'daily-life',
    'key',
    'a small object used to open a lock',
    'ключ',
    'I left the spare key at home.',
    'Я оставил запасной ключ дома.'
  ],
  [
    'daily-life',
    'breakfast',
    'the first meal of the day',
    'завтрак',
    'Breakfast is ready in the kitchen.',
    'Завтрак готов на кухне.'
  ],
  [
    'daily-life',
    'weekend',
    'Saturday and Sunday as a period of rest',
    'выходные',
    'We usually visit family at the weekend.',
    'По выходным мы обычно навещаем семью.'
  ],

  // Work
  [
    'work',
    'colleague',
    'a person someone works with',
    'коллега',
    'My colleague helped with the presentation.',
    'Мой коллега помог с презентацией.'
  ],
  [
    'work',
    'manager',
    'a person responsible for a team or business',
    'руководитель',
    'The manager approved the new plan.',
    'Руководитель утвердил новый план.'
  ],
  [
    'work',
    'salary',
    'regular payment received for work',
    'зарплата',
    'The salary is paid at the end of the month.',
    'Зарплату выплачивают в конце месяца.'
  ],
  [
    'work',
    'interview',
    'a formal meeting for a job applicant',
    'собеседование',
    'Her job interview went well.',
    'Её собеседование прошло хорошо.'
  ],
  [
    'work',
    'resume',
    'a document listing education and work experience',
    'резюме',
    'Send your resume before Friday.',
    'Отправьте резюме до пятницы.'
  ],
  [
    'work',
    'promotion',
    'a move to a more important job or rank',
    'повышение',
    'He received a promotion last month.',
    'В прошлом месяце он получил повышение.'
  ],
  [
    'work',
    'task',
    'a piece of work that must be completed',
    'задача',
    'This task should take one hour.',
    'Эта задача должна занять один час.'
  ],
  [
    'work',
    'project',
    'a planned piece of work with a specific goal',
    'проект',
    'The project is nearly complete.',
    'Проект почти завершён.'
  ],
  [
    'work',
    'meeting',
    'an occasion when people gather to discuss work',
    'совещание',
    'The team meeting starts at ten.',
    'Совещание команды начинается в десять.'
  ],
  [
    'work',
    'office',
    'a place where professional work is done',
    'офис',
    'Our office is on the third floor.',
    'Наш офис находится на третьем этаже.'
  ],
  [
    'work',
    'shift',
    'a scheduled period of work',
    'смена',
    'Her evening shift ends at midnight.',
    'Её вечерняя смена заканчивается в полночь.'
  ],
  [
    'work',
    'contract',
    'a formal agreement between people or organizations',
    'договор',
    'Read the contract before signing it.',
    'Прочитайте договор перед подписанием.'
  ],
  [
    'work',
    'client',
    'a person or company receiving professional services',
    'клиент',
    'The client requested a small change.',
    'Клиент попросил внести небольшое изменение.'
  ],
  [
    'work',
    'report',
    'a document presenting facts or results',
    'отчёт',
    'I finished the monthly report.',
    'Я закончил ежемесячный отчёт.'
  ],
  [
    'work',
    'feedback',
    'comments intended to improve someone’s work',
    'обратная связь',
    'The supervisor gave useful feedback.',
    'Руководитель дал полезную обратную связь.'
  ],
  [
    'work',
    'teamwork',
    'the activity of working well as a group',
    'командная работа',
    'Good teamwork saved us time.',
    'Хорошая командная работа сэкономила нам время.'
  ],
  [
    'work',
    'workload',
    'the amount of work a person must do',
    'рабочая нагрузка',
    'My workload increases in December.',
    'Моя рабочая нагрузка возрастает в декабре.'
  ],
  [
    'work',
    'vacancy',
    'an available job position',
    'вакансия',
    'The company posted a new vacancy.',
    'Компания опубликовала новую вакансию.'
  ],
  [
    'work',
    'remote work',
    'work done away from an employer’s office',
    'удалённая работа',
    'Remote work allows a flexible schedule.',
    'Удалённая работа позволяет иметь гибкий график.'
  ],
  [
    'work',
    'achievement',
    'something successfully completed through effort',
    'достижение',
    'Finishing the project was a major achievement.',
    'Завершение проекта стало большим достижением.'
  ],

  // Education
  [
    'education',
    'classroom',
    'a room where students are taught',
    'класс',
    'The students entered the classroom.',
    'Ученики вошли в класс.'
  ],
  [
    'education',
    'teacher',
    'a person whose job is to teach',
    'учитель',
    'The teacher explained the new topic.',
    'Учитель объяснил новую тему.'
  ],
  [
    'education',
    'student',
    'a person who studies at a school or university',
    'учащийся',
    'Every student received a textbook.',
    'Каждый учащийся получил учебник.'
  ],
  [
    'education',
    'homework',
    'schoolwork done outside the classroom',
    'домашнее задание',
    'I completed my homework early.',
    'Я рано закончил домашнее задание.'
  ],
  [
    'education',
    'textbook',
    'a book used to study a subject',
    'учебник',
    'Open the textbook on page twenty.',
    'Откройте учебник на двадцатой странице.'
  ],
  [
    'education',
    'lesson',
    'a period of time used for teaching',
    'урок',
    'Today’s lesson is about grammar.',
    'Сегодняшний урок посвящён грамматике.'
  ],
  [
    'education',
    'exam',
    'a formal test of knowledge or ability',
    'экзамен',
    'The final exam is next week.',
    'Итоговый экзамен состоится на следующей неделе.'
  ],
  [
    'education',
    'grade',
    'a score given for academic work',
    'оценка',
    'She received a high grade in mathematics.',
    'Она получила высокую оценку по математике.'
  ],
  [
    'education',
    'subject',
    'an area of knowledge studied at school',
    'предмет',
    'History is his favorite subject.',
    'История — его любимый предмет.'
  ],
  [
    'education',
    'course',
    'a series of lessons on a particular subject',
    'курс',
    'I enrolled in an online course.',
    'Я записался на онлайн-курс.'
  ],
  [
    'education',
    'lecture',
    'an educational talk given to a group',
    'лекция',
    'The lecture begins at nine.',
    'Лекция начинается в девять.'
  ],
  [
    'education',
    'assignment',
    'a piece of work given to a student',
    'учебное задание',
    'The assignment is due tomorrow.',
    'Учебное задание нужно сдать завтра.'
  ],
  [
    'education',
    'scholarship',
    'money awarded to support a student’s education',
    'стипендия',
    'She won a scholarship to study abroad.',
    'Она получила стипендию для учёбы за границей.'
  ],
  [
    'education',
    'library',
    'a place where books and other resources are kept',
    'библиотека',
    'We studied together in the library.',
    'Мы вместе занимались в библиотеке.'
  ],
  [
    'education',
    'research',
    'careful study intended to discover new information',
    'исследование',
    'The research focuses on language learning.',
    'Исследование посвящено изучению языков.'
  ],
  [
    'education',
    'degree',
    'a qualification awarded by a university',
    'учёная степень',
    'He earned a degree in engineering.',
    'Он получил степень в области инженерии.'
  ],
  [
    'education',
    'semester',
    'one of the main periods of an academic year',
    'семестр',
    'The new semester starts in September.',
    'Новый семестр начинается в сентябре.'
  ],
  [
    'education',
    'curriculum',
    'the subjects included in a course of study',
    'учебная программа',
    'The curriculum includes practical lessons.',
    'Учебная программа включает практические занятия.'
  ],
  [
    'education',
    'certificate',
    'an official document proving a qualification',
    'сертификат',
    'Students receive a certificate after the course.',
    'После курса студенты получают сертификат.'
  ],
  [
    'education',
    'knowledge',
    'information and understanding gained through learning',
    'знания',
    'Reading expands your knowledge.',
    'Чтение расширяет ваши знания.'
  ],

  // Technology
  [
    'technology',
    'software',
    'programs used by a computer',
    'программное обеспечение',
    'The software needs an update.',
    'Программному обеспечению требуется обновление.'
  ],
  [
    'technology',
    'hardware',
    'the physical parts of a computer system',
    'оборудование',
    'The technician checked the hardware.',
    'Техник проверил оборудование.'
  ],
  [
    'technology',
    'browser',
    'a program used to access websites',
    'браузер',
    'Open the page in your browser.',
    'Откройте страницу в браузере.'
  ],
  [
    'technology',
    'keyboard',
    'a set of keys used to type on a computer',
    'клавиатура',
    'This keyboard is comfortable to use.',
    'Этой клавиатурой удобно пользоваться.'
  ],
  [
    'technology',
    'screen',
    'the surface on which digital images appear',
    'экран',
    'The message appeared on the screen.',
    'Сообщение появилось на экране.'
  ],
  [
    'technology',
    'network',
    'connected computers that exchange information',
    'сеть',
    'The office network is temporarily unavailable.',
    'Офисная сеть временно недоступна.'
  ],
  [
    'technology',
    'update',
    'a newer version or recent improvement',
    'обновление',
    'Install the security update today.',
    'Установите обновление безопасности сегодня.'
  ],
  [
    'technology',
    'backup',
    'a copy of data kept in case the original is lost',
    'резервная копия',
    'Create a backup before changing the system.',
    'Создайте резервную копию перед изменением системы.'
  ],
  [
    'technology',
    'file',
    'a named collection of digital information',
    'файл',
    'Attach the file to the message.',
    'Прикрепите файл к сообщению.'
  ],
  [
    'technology',
    'folder',
    'a digital container used to organize files',
    'папка',
    'Save the document in this folder.',
    'Сохраните документ в этой папке.'
  ],
  [
    'technology',
    'account',
    'a personal record used to access a service',
    'учётная запись',
    'Create an account with your email.',
    'Создайте учётную запись с помощью электронной почты.'
  ],
  [
    'technology',
    'download',
    'to copy data from the internet to a device',
    'скачивать',
    'Download the report as a PDF.',
    'Скачайте отчёт в формате PDF.'
  ],
  [
    'technology',
    'upload',
    'to send data from a device to an online service',
    'загружать',
    'Upload a photo to your profile.',
    'Загрузите фотографию в свой профиль.'
  ],
  [
    'technology',
    'database',
    'an organized collection of electronic data',
    'база данных',
    'The application stores users in a database.',
    'Приложение хранит пользователей в базе данных.'
  ],
  [
    'technology',
    'server',
    'a computer that provides data or services',
    'сервер',
    'The server responded in two seconds.',
    'Сервер ответил за две секунды.'
  ],
  [
    'technology',
    'application',
    'a program designed for a particular purpose',
    'приложение',
    'The application works on mobile devices.',
    'Приложение работает на мобильных устройствах.'
  ],
  [
    'technology',
    'charger',
    'a device used to fill a battery with power',
    'зарядное устройство',
    'I forgot my phone charger.',
    'Я забыл зарядное устройство для телефона.'
  ],
  [
    'technology',
    'battery',
    'a device that stores and supplies electrical power',
    'аккумулятор',
    'The battery lasts all day.',
    'Аккумулятор работает весь день.'
  ],
  [
    'technology',
    'wireless',
    'using radio signals instead of cables',
    'беспроводной',
    'The headphones use a wireless connection.',
    'Наушники используют беспроводное соединение.'
  ],
  [
    'technology',
    'settings',
    'controls used to configure a device or program',
    'настройки',
    'You can change the language in settings.',
    'Язык можно изменить в настройках.'
  ],

  // Health
  [
    'health',
    'symptom',
    'a physical sign of an illness',
    'симптом',
    'A sore throat can be a symptom of a cold.',
    'Боль в горле может быть симптомом простуды.'
  ],
  [
    'health',
    'treatment',
    'medical care given to improve an illness',
    'лечение',
    'The treatment takes several weeks.',
    'Лечение занимает несколько недель.'
  ],
  [
    'health',
    'medicine',
    'a substance used to treat illness or pain',
    'лекарство',
    'Take the medicine after meals.',
    'Принимайте лекарство после еды.'
  ],
  [
    'health',
    'pharmacy',
    'a place where medicines are prepared and sold',
    'аптека',
    'The pharmacy closes at nine.',
    'Аптека закрывается в девять.'
  ],
  [
    'health',
    'hospital',
    'a place where sick or injured people receive care',
    'больница',
    'He was taken to the hospital.',
    'Его отвезли в больницу.'
  ],
  [
    'health',
    'patient',
    'a person receiving medical care',
    'пациент',
    'The patient is feeling better today.',
    'Сегодня пациент чувствует себя лучше.'
  ],
  [
    'health',
    'nurse',
    'a person trained to care for sick people',
    'медсестра',
    'The nurse checked my temperature.',
    'Медсестра измерила мне температуру.'
  ],
  [
    'health',
    'recovery',
    'the process of becoming healthy again',
    'восстановление',
    'Rest is important for recovery.',
    'Отдых важен для восстановления.'
  ],
  [
    'health',
    'injury',
    'physical damage to the body',
    'травма',
    'The player returned after a knee injury.',
    'Игрок вернулся после травмы колена.'
  ],
  [
    'health',
    'fever',
    'an unusually high body temperature',
    'жар',
    'The child has a slight fever.',
    'У ребёнка небольшой жар.'
  ],
  [
    'health',
    'cough',
    'a sudden action that forces air from the throat',
    'кашель',
    'His cough disappeared after a few days.',
    'Его кашель прошёл через несколько дней.'
  ],
  [
    'health',
    'headache',
    'pain felt in the head',
    'головная боль',
    'A glass of water helped my headache.',
    'Стакан воды помог от головной боли.'
  ],
  [
    'health',
    'blood pressure',
    'the force of blood moving through the body',
    'кровяное давление',
    'The doctor measured my blood pressure.',
    'Врач измерил моё кровяное давление.'
  ],
  [
    'health',
    'checkup',
    'a routine medical examination',
    'медицинский осмотр',
    'I have an annual checkup tomorrow.',
    'Завтра у меня ежегодный медицинский осмотр.'
  ],
  [
    'health',
    'prescription',
    'a doctor’s written order for medicine',
    'рецепт врача',
    'You need a prescription for this medicine.',
    'Для этого лекарства нужен рецепт врача.'
  ],
  [
    'health',
    'emergency',
    'a serious and unexpected situation needing immediate action',
    'экстренная ситуация',
    'Call this number in an emergency.',
    'Позвоните по этому номеру в экстренной ситуации.'
  ],
  [
    'health',
    'healthy',
    'in good physical or mental condition',
    'здоровый',
    'A balanced diet helps you stay healthy.',
    'Сбалансированное питание помогает оставаться здоровым.'
  ],
  [
    'health',
    'exercise',
    'physical activity done to improve health',
    'физические упражнения',
    'Regular exercise strengthens the heart.',
    'Регулярные упражнения укрепляют сердце.'
  ],
  [
    'health',
    'sleep',
    'the natural state of rest for the body and mind',
    'сон',
    'Adults need enough sleep every night.',
    'Взрослым нужно достаточно сна каждую ночь.'
  ],
  [
    'health',
    'nutrition',
    'the process of getting food needed for health',
    'питание',
    'Good nutrition supports recovery.',
    'Правильное питание способствует восстановлению.'
  ],

  // Sport
  [
    'sport',
    'athlete',
    'a person trained to compete in sports',
    'спортсмен',
    'The athlete trains twice a day.',
    'Спортсмен тренируется дважды в день.'
  ],
  [
    'sport',
    'coach',
    'a person who trains a player or team',
    'тренер',
    'The coach explained the new strategy.',
    'Тренер объяснил новую стратегию.'
  ],
  [
    'sport',
    'team',
    'a group of players competing together',
    'команда',
    'Our team won the final game.',
    'Наша команда выиграла финальную игру.'
  ],
  [
    'sport',
    'match',
    'an organized sports competition',
    'матч',
    'The match begins at seven.',
    'Матч начинается в семь.'
  ],
  [
    'sport',
    'tournament',
    'a series of contests that produces a winner',
    'турнир',
    'Sixteen teams entered the tournament.',
    'В турнире приняли участие шестнадцать команд.'
  ],
  [
    'sport',
    'score',
    'the number of points achieved in a game',
    'счёт',
    'The final score was two to one.',
    'Итоговый счёт был два — один.'
  ],
  [
    'sport',
    'goal',
    'a point scored by sending a ball into a target',
    'гол',
    'She scored the winning goal.',
    'Она забила победный гол.'
  ],
  [
    'sport',
    'referee',
    'an official who makes sure rules are followed',
    'судья',
    'The referee stopped the match.',
    'Судья остановил матч.'
  ],
  [
    'sport',
    'stadium',
    'a large place where sports events are held',
    'стадион',
    'The stadium can hold fifty thousand fans.',
    'Стадион вмещает пятьдесят тысяч болельщиков.'
  ],
  [
    'sport',
    'workout',
    'a period of physical training',
    'тренировка',
    'Today’s workout focused on strength.',
    'Сегодняшняя тренировка была направлена на силу.'
  ],
  [
    'sport',
    'warm-up',
    'light exercise done before harder activity',
    'разминка',
    'Always begin training with a warm-up.',
    'Всегда начинайте тренировку с разминки.'
  ],
  [
    'sport',
    'victory',
    'success in a game or competition',
    'победа',
    'The crowd celebrated the victory.',
    'Толпа праздновала победу.'
  ],
  [
    'sport',
    'defeat',
    'the experience of losing a competition',
    'поражение',
    'The team learned from its defeat.',
    'Команда извлекла урок из своего поражения.'
  ],
  [
    'sport',
    'championship',
    'a competition that decides the best player or team',
    'чемпионат',
    'She qualified for the national championship.',
    'Она прошла отбор на национальный чемпионат.'
  ],
  [
    'sport',
    'equipment',
    'items needed for a particular sport',
    'снаряжение',
    'Check your equipment before climbing.',
    'Проверьте снаряжение перед восхождением.'
  ],
  [
    'sport',
    'race',
    'a competition to see who is fastest',
    'гонка',
    'He finished the race in first place.',
    'Он закончил гонку на первом месте.'
  ],
  [
    'sport',
    'swimming',
    'the activity of moving through water',
    'плавание',
    'Swimming is good for the whole body.',
    'Плавание полезно для всего тела.'
  ],
  [
    'sport',
    'cycling',
    'the activity of riding a bicycle',
    'велоспорт',
    'Cycling is popular in this city.',
    'Велоспорт популярен в этом городе.'
  ],
  [
    'sport',
    'football',
    'a game in which teams kick a ball',
    'футбол',
    'They play football every Sunday.',
    'Они играют в футбол каждое воскресенье.'
  ],
  [
    'sport',
    'basketball',
    'a game in which teams throw a ball through a hoop',
    'баскетбол',
    'Basketball requires quick movement.',
    'Баскетбол требует быстрых движений.'
  ],

  // Food
  [
    'food',
    'ingredient',
    'one of the foods used to make a dish',
    'ингредиент',
    'Fresh tomatoes are the main ingredient.',
    'Свежие помидоры — главный ингредиент.'
  ],
  [
    'food',
    'meal',
    'food eaten at a particular time',
    'приём пищи',
    'Breakfast is my favorite meal.',
    'Завтрак — мой любимый приём пищи.'
  ],
  [
    'food',
    'dish',
    'food prepared in a particular way',
    'блюдо',
    'This dish is served with rice.',
    'Это блюдо подают с рисом.'
  ],
  [
    'food',
    'flavor',
    'the particular taste of food or drink',
    'вкус',
    'Lemon adds a fresh flavor.',
    'Лимон добавляет свежий вкус.'
  ],
  [
    'food',
    'spicy',
    'having a strong, hot flavor',
    'острый',
    'This soup is too spicy for me.',
    'Этот суп слишком острый для меня.'
  ],
  [
    'food',
    'sweet',
    'having a taste like sugar',
    'сладкий',
    'The apples are crisp and sweet.',
    'Яблоки хрустящие и сладкие.'
  ],
  [
    'food',
    'sour',
    'having a sharp taste like lemon',
    'кислый',
    'The yogurt tastes slightly sour.',
    'Йогурт имеет слегка кислый вкус.'
  ],
  [
    'food',
    'bitter',
    'having a strong taste that is not sweet',
    'горький',
    'Dark chocolate can taste bitter.',
    'Тёмный шоколад может быть горьким.'
  ],
  [
    'food',
    'boil',
    'to cook food in very hot water',
    'варить',
    'Boil the potatoes for fifteen minutes.',
    'Варите картофель пятнадцать минут.'
  ],
  [
    'food',
    'fry',
    'to cook food in hot oil',
    'жарить',
    'Fry the onions until they are soft.',
    'Обжарьте лук до мягкости.'
  ],
  [
    'food',
    'bake',
    'to cook food using dry heat in an oven',
    'запекать',
    'Bake the bread for thirty minutes.',
    'Выпекайте хлеб тридцать минут.'
  ],
  [
    'food',
    'slice',
    'to cut food into thin flat pieces',
    'нарезать ломтиками',
    'Slice the cucumber into the salad.',
    'Нарежьте огурец ломтиками в салат.'
  ],
  [
    'food',
    'kitchen',
    'a room where food is prepared',
    'кухня',
    'Dinner is ready in the kitchen.',
    'Ужин готов на кухне.'
  ],
  [
    'food',
    'menu',
    'a list of food available in a restaurant',
    'меню',
    'Could we see the menu, please?',
    'Можно посмотреть меню, пожалуйста?'
  ],
  [
    'food',
    'order',
    'a request for food or drink in a restaurant',
    'заказ',
    'The waiter brought our order.',
    'Официант принёс наш заказ.'
  ],
  [
    'food',
    'dessert',
    'sweet food eaten at the end of a meal',
    'десерт',
    'We shared a chocolate dessert.',
    'Мы разделили шоколадный десерт.'
  ],
  [
    'food',
    'beverage',
    'a drink of any kind',
    'напиток',
    'Tea is the most popular hot beverage here.',
    'Чай здесь — самый популярный горячий напиток.'
  ],
  [
    'food',
    'vegetables',
    'plants or parts of plants eaten as food',
    'овощи',
    'Add more vegetables to the soup.',
    'Добавьте в суп больше овощей.'
  ],
  [
    'food',
    'fruit',
    'the sweet part of a plant containing seeds',
    'фрукты',
    'Fresh fruit is available all year.',
    'Свежие фрукты доступны круглый год.'
  ],
  [
    'food',
    'appetite',
    'the feeling of wanting to eat',
    'аппетит',
    'The long walk gave me an appetite.',
    'После долгой прогулки у меня появился аппетит.'
  ],

  // Shopping
  [
    'shopping',
    'discount',
    'a reduction in the usual price',
    'скидка',
    'Students receive a ten percent discount.',
    'Студенты получают скидку десять процентов.'
  ],
  [
    'shopping',
    'price',
    'the amount of money needed to buy something',
    'цена',
    'The price includes delivery.',
    'Цена включает доставку.'
  ],
  [
    'shopping',
    'cashier',
    'a person who receives payments in a store',
    'кассир',
    'The cashier gave me the receipt.',
    'Кассир дал мне чек.'
  ],
  [
    'shopping',
    'customer',
    'a person who buys goods or services',
    'покупатель',
    'The customer asked for another size.',
    'Покупатель попросил другой размер.'
  ],
  [
    'shopping',
    'basket',
    'a container used to carry items in a store',
    'корзина',
    'Put the bread in the basket.',
    'Положите хлеб в корзину.'
  ],
  [
    'shopping',
    'cart',
    'a wheeled container used while shopping',
    'тележка',
    'The shopping cart is almost full.',
    'Тележка для покупок почти полная.'
  ],
  [
    'shopping',
    'fitting room',
    'a room where customers try on clothes',
    'примерочная',
    'The fitting room is on the left.',
    'Примерочная находится слева.'
  ],
  [
    'shopping',
    'size',
    'a measurement describing how large something is',
    'размер',
    'Do you have this shirt in my size?',
    'У вас есть эта рубашка моего размера?'
  ],
  [
    'shopping',
    'brand',
    'a company name used to identify products',
    'бренд',
    'This brand offers a long warranty.',
    'Этот бренд предлагает длительную гарантию.'
  ],
  [
    'shopping',
    'refund',
    'money returned after a product is taken back',
    'возврат денег',
    'The store issued a full refund.',
    'Магазин оформил полный возврат денег.'
  ],
  [
    'shopping',
    'exchange',
    'replacing a purchased item with another',
    'обмен',
    'Can I exchange these shoes?',
    'Можно обменять эти туфли?'
  ],
  [
    'shopping',
    'cash',
    'money in the form of notes and coins',
    'наличные',
    'I paid for the coffee in cash.',
    'Я заплатил за кофе наличными.'
  ],
  [
    'shopping',
    'card',
    'a plastic payment method linked to an account',
    'банковская карта',
    'You can pay by card at the checkout.',
    'На кассе можно оплатить картой.'
  ],
  [
    'shopping',
    'wallet',
    'a small case for carrying money and cards',
    'кошелёк',
    'He keeps the receipt in his wallet.',
    'Он хранит чек в кошельке.'
  ],
  [
    'shopping',
    'purchase',
    'something bought or the act of buying it',
    'покупка',
    'Keep proof of your purchase.',
    'Сохраните подтверждение покупки.'
  ],
  [
    'shopping',
    'store',
    'a place where goods are sold',
    'магазин',
    'The store opens at nine.',
    'Магазин открывается в девять.'
  ],
  [
    'shopping',
    'market',
    'a place where people buy and sell goods',
    'рынок',
    'We bought fresh fruit at the market.',
    'Мы купили свежие фрукты на рынке.'
  ],
  [
    'shopping',
    'sale',
    'a period when goods are offered at lower prices',
    'распродажа',
    'The winter sale begins tomorrow.',
    'Зимняя распродажа начинается завтра.'
  ],
  [
    'shopping',
    'delivery',
    'the act of bringing goods to a customer',
    'доставка',
    'Free delivery takes three days.',
    'Бесплатная доставка занимает три дня.'
  ],
  [
    'shopping',
    'warranty',
    'a written promise to repair or replace a product',
    'гарантия',
    'The laptop has a two-year warranty.',
    'На ноутбук действует двухлетняя гарантия.'
  ],

  // Nature
  [
    'nature',
    'mountain',
    'a very high area of land with steep sides',
    'гора',
    'Snow covered the top of the mountain.',
    'Снег покрыл вершину горы.'
  ],
  [
    'nature',
    'river',
    'a large natural stream of water',
    'река',
    'The river flows through the valley.',
    'Река течёт через долину.'
  ],
  [
    'nature',
    'lake',
    'a large area of water surrounded by land',
    'озеро',
    'The lake is calm in the morning.',
    'Озеро спокойно утром.'
  ],
  [
    'nature',
    'ocean',
    'the huge body of salt water covering much of Earth',
    'океан',
    'The island lies in the Pacific Ocean.',
    'Остров находится в Тихом океане.'
  ],
  [
    'nature',
    'valley',
    'low land between hills or mountains',
    'долина',
    'A small village stands in the valley.',
    'В долине стоит небольшая деревня.'
  ],
  [
    'nature',
    'desert',
    'a very dry area with little rain',
    'пустыня',
    'Temperatures fall quickly in the desert at night.',
    'Ночью температура в пустыне быстро падает.'
  ],
  [
    'nature',
    'island',
    'an area of land surrounded by water',
    'остров',
    'The island is home to rare birds.',
    'На острове обитают редкие птицы.'
  ],
  [
    'nature',
    'waterfall',
    'water falling from a high place',
    'водопад',
    'A narrow path leads to the waterfall.',
    'Узкая тропа ведёт к водопаду.'
  ],
  [
    'nature',
    'climate',
    'the usual weather conditions of a region',
    'климат',
    'The region has a warm climate.',
    'В регионе тёплый климат.'
  ],
  [
    'nature',
    'weather',
    'the condition of the air at a particular time',
    'погода',
    'The weather changed during the afternoon.',
    'Во второй половине дня погода изменилась.'
  ],
  [
    'nature',
    'wildlife',
    'animals and plants living naturally in an area',
    'дикая природа',
    'The park protects local wildlife.',
    'Парк защищает местную дикую природу.'
  ],
  [
    'nature',
    'plant',
    'a living thing that grows in soil or water',
    'растение',
    'This plant needs plenty of light.',
    'Этому растению нужно много света.'
  ],
  [
    'nature',
    'tree',
    'a tall plant with a wooden trunk and branches',
    'дерево',
    'The old tree provides shade.',
    'Старое дерево даёт тень.'
  ],
  [
    'nature',
    'flower',
    'the colorful part of a plant that produces seeds',
    'цветок',
    'A yellow flower grew beside the path.',
    'Жёлтый цветок вырос у тропинки.'
  ],
  [
    'nature',
    'soil',
    'the upper layer of earth in which plants grow',
    'почва',
    'The soil is rich and dark.',
    'Почва плодородная и тёмная.'
  ],
  [
    'nature',
    'meadow',
    'a field covered with grass and flowers',
    'луг',
    'Horses were grazing in the meadow.',
    'Лошади паслись на лугу.'
  ],
  [
    'nature',
    'coast',
    'the land beside the sea',
    'побережье',
    'High cliffs line the coast.',
    'Высокие скалы тянутся вдоль побережья.'
  ],
  [
    'nature',
    'cave',
    'a large natural opening in rock or underground',
    'пещера',
    'The cave stays cool in summer.',
    'Летом в пещере прохладно.'
  ],
  [
    'nature',
    'sunrise',
    'the time when the sun first appears in the morning',
    'восход солнца',
    'We watched the sunrise from the hill.',
    'Мы наблюдали восход солнца с холма.'
  ],
  [
    'nature',
    'environment',
    'the natural world in which people and animals live',
    'окружающая среда',
    'Recycling helps protect the environment.',
    'Переработка помогает защищать окружающую среду.'
  ]
] as const satisfies readonly CatalogSeedRow[];
