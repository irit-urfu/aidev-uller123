const places = {
  "pond": {
    "id": "pond",
    "name": "Городской пруд",
    "address": "Екатеринбург, Набережная Городского пруда",
    "description": "Пройдите вдоль воды и посмотрите на город с набережной. Здесь удобно начать прогулку без посещения зданий.",
    "art": "city",
    "lat": 56.844578,
    "lon": 60.5967991,
    "map": "https://yandex.ru/maps/?ll=60.5967991%2C56.8445780&z=18&pt=60.5967991%2C56.8445780%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/relation/2277566",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/relation/2277566",
    "checked": "01.11.2026",
    "photo": "assets/pond-commons.jpg"
  },
  "house": {
    "id": "house",
    "name": "Дом Севастьянова",
    "address": "Екатеринбург, проспект Ленина, 35",
    "description": "Рассмотрите зелёно-белый фасад с набережной. В этой прогулке предусмотрен только осмотр здания снаружи.",
    "art": "house",
    "lat": 56.839198,
    "lon": 60.606096,
    "map": "https://yandex.ru/maps/org/dom_n_i_sevastyanova/22482999115/",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/way/51503505",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/way/51503505",
    "checked": "01.11.2026",
    "photo": "assets/house-photo.jpg"
  },
  "square": {
    "id": "square",
    "name": "Исторический сквер",
    "address": "Екатеринбург, Исторический сквер, у Плотинки",
    "description": "Спуститесь к Исети и посмотрите на пространство бывшего городского завода. Остановка посвящена прогулке по скверу, без входа в музеи.",
    "art": "city",
    "lat": 56.8380472,
    "lon": 60.6045274,
    "map": "https://yandex.ru/maps/org/istoricheskiy_skver/134255121230/",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/node/3001797665",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/node/3001797665",
    "checked": "01.11.2026",
    "photo": "assets/architecture-photo.jpg"
  },
  "garden": {
    "id": "garden",
    "name": "Харитоновский сад",
    "address": "Екатеринбург, Харитоновский сад, вход со стороны ул. Карла Либкнехта",
    "description": "Пройдите по аллеям сада и сделайте круг у пруда. Вместо плотного расписания здесь оставлена пауза для спокойной прогулки.",
    "art": "park",
    "lat": 56.8465299,
    "lon": 60.613254,
    "map": "https://yandex.ru/maps/?ll=60.6132540%2C56.8465299&z=18&pt=60.6132540%2C56.8465299%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/way/35090291",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/way/35090291",
    "checked": "01.11.2026",
    "photo": "assets/garden-commons.jpg"
  },
  "palace": {
    "id": "palace",
    "name": "Усадьба Расторгуевых — Харитоновых",
    "address": "Екатеринбург, улица Карла Либкнехта, 44",
    "description": "Посмотрите на усадебный ансамбль со стороны улицы и сравните его строгий фасад с зелёным садом рядом. Посещение внутренних помещений не предусмотрено.",
    "art": "house",
    "lat": 56.8454568,
    "lon": 60.6115586,
    "map": "https://yandex.ru/maps/?ll=60.6115586%2C56.8454568&z=18&pt=60.6115586%2C56.8454568%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/way/46990846",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/way/46990846",
    "checked": "01.11.2026",
    "photo": "assets/palace-commons.jpg"
  },
  "architecture": {
    "id": "architecture",
    "name": "Музей архитектуры и дизайна",
    "address": "Екатеринбург, улица Горького, 4А",
    "description": "Рассмотрите архитектуру города в музейных макетах и экспозициях. В расходы включён общий взрослый входной билет; отдельные выставки могут оплачиваться иначе.",
    "art": "museum",
    "lat": 56.8359067,
    "lon": 60.6056522,
    "map": "https://yandex.ru/maps/org/muzey_arkhitektury_i_dizayna/1053402153/",
    "website": "https://museumarch.ru/",
    "locationSource": "https://www.openstreetmap.org/node/3656636651",
    "cost": 400,
    "costLabel": "Входной билет",
    "priceSource": "https://museumarch.ru/service",
    "checked": "01.11.2026",
    "photo": "assets/architecture-photo.jpg"
  },
  "stone": {
    "id": "stone",
    "name": "Музей камнерезного и ювелирного искусства",
    "address": "Екатеринбург, проспект Ленина, 37",
    "description": "Остановка для знакомства с уральским камнем и работой мастеров. Перед посещением уточните билет и доступную экспозицию: подтверждённой цены в каталоге пока нет.",
    "art": "museum",
    "lat": 56.8390869,
    "lon": 60.6069484,
    "map": "https://yandex.ru/maps/?ll=60.6069484%2C56.8390869&z=18&pt=60.6069484%2C56.8390869%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/node/474949912",
    "cost": null,
    "costLabel": "Входной билет",
    "priceSource": null,
    "checked": null,
    "photo": "assets/stone-commons.jpg"
  },
  "yeltsin": {
    "id": "yeltsin",
    "name": "Ельцин Центр",
    "address": "Екатеринбург, улица Бориса Ельцина, 3",
    "description": "Посмотрите на современное здание у воды и посетите музей, если он входит в ваши планы. Стоимость посещения музея пока не подтверждена в каталоге.",
    "art": "tower",
    "lat": 56.8448759,
    "lon": 60.5911672,
    "map": "https://yandex.ru/maps/?ll=60.5911672%2C56.8448759&z=18&pt=60.5911672%2C56.8448759%2Cpm2gnm",
    "website": "https://yeltsin.ru/",
    "locationSource": "https://www.openstreetmap.org/way/97946956",
    "cost": null,
    "costLabel": "Входной билет",
    "priceSource": null,
    "checked": null,
    "photo": "assets/yeltsin-commons.jpg"
  },
  "vysotsky": {
    "id": "vysotsky",
    "name": "Смотровая площадка «Высоцкий»",
    "address": "Екатеринбург, улица Малышева, 51",
    "description": "Поднимитесь на смотровую площадку, чтобы увидеть расположение улиц и Исеть сверху. Билет нужно уточнить на официальном сайте; покупка билетов в сервис не входит.",
    "art": "tower",
    "lat": 56.8361062,
    "lon": 60.6146045,
    "map": "https://yandex.ru/maps/?ll=60.6146045%2C56.8361062&z=18&pt=60.6146045%2C56.8361062%2Cpm2gnm",
    "website": "https://visotsky-e.ru/",
    "locationSource": "https://www.openstreetmap.org/way/41109482",
    "cost": null,
    "costLabel": "Входной билет",
    "priceSource": null,
    "checked": null,
    "photo": "assets/vysotsky-commons.jpg"
  },
  "keyboard": {
    "id": "keyboard",
    "name": "Памятник клавиатуре",
    "address": "Екатеринбург, Набережная Исети, у ул. Горького",
    "description": "Найдите большую клавиатуру на берегу Исети и сравните знакомые клавиши с их городским масштабом. Это наружная остановка, без входного билета.",
    "art": "street",
    "lat": 56.8324282,
    "lon": 60.6075184,
    "map": "https://yandex.ru/maps/?ll=60.6075184%2C56.8324282&z=18&pt=60.6075184%2C56.8324282%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/node/3002726098",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/node/3002726098",
    "checked": "01.11.2026",
    "photo": "assets/keyboard-commons.jpg"
  },
  "literary": {
    "id": "literary",
    "name": "Литературный квартал",
    "address": "Екатеринбург, Литературный квартал, ул. Пролетарская",
    "description": "Пройдите между небольшими историческими зданиями и зелёными дорожками квартала. Здесь предусмотрен осмотр снаружи; билеты в отдельные музеи не включены.",
    "art": "park",
    "lat": 56.8428939,
    "lon": 60.6072249,
    "map": "https://yandex.ru/maps/?ll=60.6072249%2C56.8428939&z=18&pt=60.6072249%2C56.8428939%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/relation/3784156",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/relation/3784156",
    "checked": "01.11.2026",
    "photo": "assets/literary-commons.jpg"
  },
  "weiner": {
    "id": "weiner",
    "name": "Улица Вайнера",
    "address": "Екатеринбург, улица Вайнера",
    "description": "Пройдите по пешеходной части улицы, обратите внимание на витрины и городские скульптуры. Для маршрутов с едой здесь предусмотрена дополнительная остановка на кофе.",
    "art": "street",
    "lat": 56.8355186,
    "lon": 60.5951377,
    "map": "https://yandex.ru/maps/?ll=60.5951377%2C56.8355186&z=18&pt=60.5951377%2C56.8355186%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/way/251166994",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/way/251166994",
    "checked": "01.11.2026",
    "photo": "assets/weiner-commons.jpg"
  },
  "dendro": {
    "id": "dendro",
    "name": "Дендрологический парк",
    "address": "Екатеринбург, улица 8 Марта, 37A",
    "description": "Переключитесь с городских улиц на аллеи и растения. Прогулка проходит по открытой части парка, без экскурсии и посещения оранжерей.",
    "art": "park",
    "lat": 56.8282908,
    "lon": 60.6036634,
    "map": "https://yandex.ru/maps/?ll=60.6036634%2C56.8282908&z=18&pt=60.6036634%2C56.8282908%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/node/8787955917",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/node/8787955917",
    "checked": "01.11.2026",
    "photo": "assets/dendro-commons.jpg"
  },
  "opera": {
    "id": "opera",
    "name": "Театр оперы и балета",
    "address": "Екатеринбург, проспект Ленина, 46А",
    "description": "Посмотрите на фасад театра со стороны проспекта Ленина. Спектакль и билет в театр в этот маршрут не входят.",
    "art": "house",
    "lat": 56.8387992,
    "lon": 60.6166294,
    "map": "https://yandex.ru/maps/?ll=60.6166294%2C56.8387992&z=18&pt=60.6166294%2C56.8387992%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/way/18077882",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/way/18077882",
    "checked": "01.11.2026",
    "photo": "assets/opera-commons.jpg"
  },
  "1905": {
    "id": "1905",
    "name": "Площадь 1905 года",
    "address": "Екатеринбург, Площадь 1905 года",
    "description": "Посмотрите на площадь и здание администрации, затем продолжите прогулку в сторону пешеходного центра. Это наружная остановка.",
    "art": "city",
    "lat": 56.8378624,
    "lon": 60.5972222,
    "map": "https://yandex.ru/maps/?ll=60.5972222%2C56.8378624&z=18&pt=60.5972222%2C56.8378624%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/way/47807305",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/way/47807305",
    "checked": "01.11.2026",
    "photo": "assets/1905-commons.jpg"
  },
  "bridge": {
    "id": "bridge",
    "name": "Царский мост",
    "address": "Екатеринбург, улица Декабристов",
    "description": "Перейдите к мосту через Исеть и посмотрите на реку с другого участка набережной. Здесь можно завершить длинную прогулку вдоль воды.",
    "art": "city",
    "lat": 56.8235172,
    "lon": 60.6131639,
    "map": "https://yandex.ru/maps/?ll=60.6131639%2C56.8235172&z=18&pt=60.6131639%2C56.8235172%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/way/922392676",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/way/922392676",
    "checked": "01.11.2026",
    "photo": "assets/bridge-commons.jpg"
  },
  "business": {
    "id": "business",
    "name": "Дом печати",
    "address": "Екатеринбург, проспект Ленина",
    "description": "Рассмотрите здание с улицы и сравните его облик с дореволюционными домами центра. Посещение заведений внутри не включено в план.",
    "art": "house",
    "lat": 56.8402756,
    "lon": 60.6141162,
    "map": "https://yandex.ru/maps/?ll=60.6141162%2C56.8402756&z=18&pt=60.6141162%2C56.8402756%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/node/5205926335",
    "cost": 0,
    "costLabel": "Осмотр снаружи / прогулка",
    "priceSource": "https://www.openstreetmap.org/node/5205926335",
    "checked": "01.11.2026",
    "photo": "assets/business-commons.jpg"
  },
  "coffee": {
    "id": "coffee",
    "name": "Кофейная пауза на Вайнера",
    "address": "Екатеринбург, улица Вайнера",
    "description": "Выберите кофейню на пешеходной улице и сделайте паузу. Конкретное заведение и заказ выбираете на месте; фиксированной подтверждённой цены в каталоге нет.",
    "art": "street",
    "lat": 56.8355186,
    "lon": 60.5951377,
    "map": "https://yandex.ru/maps/?ll=60.5951377%2C56.8355186&z=18&pt=60.5951377%2C56.8355186%2Cpm2gnm",
    "website": null,
    "locationSource": "https://www.openstreetmap.org/way/251166994",
    "cost": null,
    "costLabel": "Заказ в кофейне",
    "priceSource": null,
    "checked": null,
    "photo": "assets/weiner-commons.jpg"
  }
};
const tours = [
  {
    "id": "waterside",
    "title": "Вдоль воды, без спешки",
    "desc": "Набережная, красивые дома и маленькая пауза для себя.",
    "topics": [
      "calm",
      "architecture"
    ],
    "time": 90,
    "distance": "2,8",
    "art": "city",
    "tag": "Когда хочется выдохнуть",
    "recommended": true,
    "stops": [
      "house",
      "square",
      "keyboard"
    ]
  },
  {
    "id": "museum",
    "title": "Город, который рассказывает",
    "desc": "Два музея, уральский камень и архитектура исторического центра.",
    "topics": [
      "museums",
      "architecture"
    ],
    "time": 150,
    "distance": "2,1",
    "art": "museum",
    "tag": "Для любопытных",
    "recommended": true,
    "stops": [
      "architecture",
      "square",
      "house",
      "stone"
    ]
  },
  {
    "id": "garden",
    "title": "Потеряться в зелени",
    "desc": "Усадьба, сад и тихие дорожки Литературного квартала.",
    "topics": [
      "calm",
      "unusual"
    ],
    "time": 80,
    "distance": "2,2",
    "art": "park",
    "tag": "Поближе к природе",
    "recommended": true,
    "stops": [
      "palace",
      "garden",
      "literary"
    ]
  },
  {
    "id": "details",
    "title": "За красивыми деталями",
    "desc": "Рассмотреть разные эпохи на фасадах городских зданий.",
    "topics": [
      "architecture",
      "unusual"
    ],
    "time": 110,
    "distance": "2,6",
    "art": "house",
    "tag": "Смотреть по сторонам",
    "recommended": true,
    "stops": [
      "house",
      "literary",
      "palace",
      "business"
    ]
  },
  {
    "id": "taste",
    "title": "Гулять со вкусом",
    "desc": "Пешеходная улица, пауза на кофе и прогулка к воде.",
    "topics": [
      "food",
      "calm"
    ],
    "time": 120,
    "distance": "2,4",
    "art": "street",
    "tag": "С паузой на кофе",
    "recommended": true,
    "stops": [
      "1905",
      "weiner",
      "coffee",
      "square"
    ]
  },
  {
    "id": "new",
    "title": "Екатеринбург по-новому",
    "desc": "Музей, набережная и вид на город с высоты.",
    "topics": [
      "museums",
      "unusual"
    ],
    "time": 180,
    "distance": "4,1",
    "art": "tower",
    "tag": "Другой ракурс",
    "recommended": true,
    "stops": [
      "yeltsin",
      "pond",
      "vysotsky"
    ]
  },
  {
    "id": "first",
    "title": "Первое знакомство",
    "desc": "Главные ориентиры центра в одной короткой прогулке.",
    "topics": [
      "architecture",
      "calm"
    ],
    "time": 75,
    "distance": "1,8",
    "art": "city",
    "tag": "Если вы впервые",
    "recommended": false,
    "stops": [
      "1905",
      "house",
      "square"
    ]
  },
  {
    "id": "art-day",
    "title": "День архитектуры",
    "desc": "От музейных макетов к зданиям, которые можно увидеть рядом.",
    "topics": [
      "museums",
      "architecture"
    ],
    "time": 160,
    "distance": "3,1",
    "art": "museum",
    "tag": "Разобраться в городе",
    "recommended": false,
    "stops": [
      "architecture",
      "house",
      "opera",
      "business"
    ]
  },
  {
    "id": "small-wonders",
    "title": "Маленькие городские странности",
    "desc": "Большая клавиатура, пешеходная улица и знакомые детали в новом масштабе.",
    "topics": [
      "unusual"
    ],
    "time": 100,
    "distance": "2,9",
    "art": "street",
    "tag": "Удивляться простому",
    "recommended": false,
    "stops": [
      "weiner",
      "keyboard",
      "bridge"
    ]
  },
  {
    "id": "green-centre",
    "title": "Зелёные островки центра",
    "desc": "Открытые пространства у реки и пауза среди деревьев.",
    "topics": [
      "calm"
    ],
    "time": 95,
    "distance": "2,7",
    "art": "park",
    "tag": "Прогулка-перезагрузка",
    "recommended": false,
    "stops": [
      "square",
      "keyboard",
      "dendro"
    ]
  },
  {
    "id": "stone-city",
    "title": "Каменный характер Урала",
    "desc": "От уральских самоцветов к архитектурным деталям города.",
    "topics": [
      "museums",
      "architecture"
    ],
    "time": 140,
    "distance": "1,9",
    "art": "house",
    "tag": "Уральская история",
    "recommended": false,
    "stops": [
      "stone",
      "house",
      "architecture"
    ]
  },
  {
    "id": "coffee-river",
    "title": "Кофе и набережная",
    "desc": "Неспешный выход из пешеходного центра к Исети.",
    "topics": [
      "food",
      "calm"
    ],
    "time": 85,
    "distance": "2,0",
    "art": "street",
    "tag": "Для свободного утра",
    "recommended": false,
    "stops": [
      "coffee",
      "weiner",
      "square",
      "keyboard"
    ]
  },
  {
    "id": "old-houses",
    "title": "Истории старых домов",
    "desc": "Театр, усадьба и зелёный квартал без спешки и билетов.",
    "topics": [
      "architecture",
      "calm"
    ],
    "time": 125,
    "distance": "2,8",
    "art": "house",
    "tag": "Смотреть на фасады",
    "recommended": false,
    "stops": [
      "opera",
      "business",
      "palace",
      "literary"
    ]
  },
  {
    "id": "river-south",
    "title": "По течению Исети",
    "desc": "Более длинная прогулка вдоль исторического центра и реки.",
    "topics": [
      "calm",
      "unusual"
    ],
    "time": 130,
    "distance": "3,4",
    "art": "city",
    "tag": "Для длинной прогулки",
    "recommended": false,
    "stops": [
      "house",
      "square",
      "keyboard",
      "bridge"
    ]
  },
  {
    "id": "two-museums",
    "title": "Музеи и городской ритм",
    "desc": "Один день между современной культурой и архитектурными макетами.",
    "topics": [
      "museums"
    ],
    "time": 210,
    "distance": "3,5",
    "art": "tower",
    "tag": "Два разных взгляда",
    "recommended": false,
    "stops": [
      "yeltsin",
      "pond",
      "house",
      "architecture"
    ]
  },
  {
    "id": "lunch-culture",
    "title": "Культура с кофейной паузой",
    "desc": "Сначала музей, потом спокойный перерыв и пешеходный центр.",
    "topics": [
      "food",
      "museums"
    ],
    "time": 155,
    "distance": "2,4",
    "art": "museum",
    "tag": "Между впечатлениями",
    "recommended": false,
    "stops": [
      "architecture",
      "square",
      "coffee",
      "1905"
    ]
  },
  {
    "id": "sunset",
    "title": "Вечер у воды",
    "desc": "Широкое небо над прудом и красивый фасад в центре.",
    "topics": [
      "calm",
      "architecture"
    ],
    "time": 100,
    "distance": "2,6",
    "art": "city",
    "tag": "Ближе к вечеру",
    "recommended": false,
    "stops": [
      "yeltsin",
      "pond",
      "house"
    ]
  },
  {
    "id": "literary-morning",
    "title": "Утро в Литературном квартале",
    "desc": "Тихие дорожки, усадьба и прогулка по саду.",
    "topics": [
      "calm",
      "architecture"
    ],
    "time": 65,
    "distance": "1,6",
    "art": "park",
    "tag": "Медленное утро",
    "recommended": false,
    "stops": [
      "literary",
      "palace",
      "garden"
    ]
  },
  {
    "id": "facades-coffee",
    "title": "Фасады и кофе",
    "desc": "Дом печати, театр и остановка на пешеходной улице.",
    "topics": [
      "food",
      "architecture"
    ],
    "time": 145,
    "distance": "3,0",
    "art": "street",
    "tag": "Городские привычки",
    "recommended": false,
    "stops": [
      "business",
      "opera",
      "house",
      "coffee"
    ]
  },
  {
    "id": "height-history",
    "title": "С высоты — к истории",
    "desc": "Посмотреть на город сверху, затем изучить архитектуру и камень.",
    "topics": [
      "museums",
      "unusual"
    ],
    "time": 200,
    "distance": "2,8",
    "art": "tower",
    "tag": "От панорамы к деталям",
    "recommended": false,
    "stops": [
      "vysotsky",
      "architecture",
      "stone"
    ]
  }
];
