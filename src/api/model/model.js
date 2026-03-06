import instance from '../../utils/request.js'
import axios from 'axios'

// 房价预测FastApi
export const predictFastApi = (data) => {
  return instance.post('/predictFastApi/predictFastApi', data)
}

// 获取预测期限下拉框
export const getMonthsXl = () => {
  return instance.post('/predictFastApi/getMonthsXl')
}

// DeepSeek AI分析接口
export const analyzeWithDeepSeek = async (messages) => {
  const apiKey = 'sk-211b96b42bb74392a17c9d506aac4480'
  const baseURL = 'https://api.deepseek.com/v1'
  
  try {
    const response = await axios.post(
      `${baseURL}/chat/completions`,
      {
        model: 'deepseek-chat',
        messages: messages,
        temperature: 0.7,
        max_tokens: 2000
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        }
      }
    )
    return response.data
  } catch (error) {
    console.error('DeepSeek API调用失败:', error)
    throw error
  }
}
