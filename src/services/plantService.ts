import axiosInstance from '../api/axiosInstance';

export interface PlantResponse {
  id: number;
  stage: string;
  progress: number;
  plantedAt: string;
  totalGrowthTime: number;
  health: number;
  waterLevel: number;
  lightLevel: number;
  nutrition: number;
  variety: string;
}

export const plantService = {
  // Получить текущее состояние растения для пользователя
  async getPlant(telegramId: string): Promise<PlantResponse | null> {
    try {
      const response = await axiosInstance.get(`/plant/${telegramId}`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null; // растения нет
      }
      console.error('Ошибка получения растения:', error);
      throw error;
    }
  },

  // Посадить новое растение
  async plantSeed(telegramId: string, variety: string): Promise<PlantResponse> {
    const response = await axiosInstance.post('/plant', {
      telegramId,
      plantType: variety,
    });
    return response.data;
  },

  // Действия: полив, удобрение
  async performAction(telegramId: string, action: 'water' | 'fertilize'): Promise<{ success: boolean }> {
    const response = await axiosInstance.post('/plant/action', {
      telegramId,
      action,
    });
    return response.data;
  },

  // Собрать урожай
  async harvest(telegramId: string): Promise<{ success: boolean; rewards?: { points: number; coins: number } }> {
    const response = await axiosInstance.post('/plant/harvest', { telegramId });
    return response.data;
  },
};

export default plantService;