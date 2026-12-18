import { marketText } from '../marketText'
export const user = {
  get name() { return marketText('Асылбек') },
  username: "@asylbek_tg",
  avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Asylbek&backgroundColor=c0aede",
  level: 3,
  get levelName() { return marketText('Опытный следопыт') },
  levelProgress: 65,
  isSeller: false,
  stats: {
    routes: 5,
    trips: 3,
    challenges: 2
  },
  achievements: [
    {
      id: 1,
      get title() { return marketText('Первое восхождение!') },
      get description() { return marketText('Завершён первый маршрут') },
      icon: "mountain"
    },
    {
      id: 2,
      get title() { return marketText('Эко-герой') },
      get description() { return marketText('Собрано 5 кг мусора') },
      icon: "leaf"
    },
    {
      id: 3,
      get title() { return marketText('Фотограф') },
      get description() { return marketText('10 фото в сообществе') },
      icon: "camera"
    }
  ]
}
