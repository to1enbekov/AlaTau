import { marketText } from '../marketText'
export const guides = [
  {
    id: 1,
    get name() { return marketText('Айгерим Турсын') },
    get experience() { return marketText('5 лет опыта') },
    rating: 4.8,
    price: 15000,
    get specialization() { return marketText('Горный туризм') },
    get languages() { return [marketText('Казахский'), marketText('Русский'), marketText('Английский')] },
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Aigerim&backgroundColor=b6e3f4"
  },
  {
    id: 2,
    get name() { return marketText('Нурлан Серкебаев') },
    get experience() { return marketText('8 лет опыта') },
    rating: 4.9,
    price: 20000,
    get specialization() { return marketText('Альпинизм') },
    get languages() { return [marketText('Казахский'), marketText('Русский')] },
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Nurlan&backgroundColor=c0aede"
  },
  {
    id: 3,
    get name() { return marketText('Дана Оспанова') },
    get experience() { return marketText('3 года опыта') },
    rating: 4.7,
    price: 12000,
    get specialization() { return marketText('Экотуризм') },
    get languages() { return [marketText('Казахский'), marketText('Русский'), marketText('Английский')] },
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Dana&backgroundColor=ffdfbf"
  },
  {
    id: 4,
    get name() { return marketText('Ерлан Жумабаев') },
    get experience() { return marketText('10 лет опыта') },
    rating: 5.0,
    price: 25000,
    get specialization() { return marketText('Скальный туризм') },
    get languages() { return [marketText('Казахский'), marketText('Русский'), marketText('Английский'), marketText('Немецкий')] },
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Erlan&backgroundColor=d1d4f9"
  }
]
