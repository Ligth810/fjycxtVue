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

// 爬虫接口
export const crawler = (data) => {
  return instance.post('/predictFastApi/crawler', data)
}

// DeepSeek AI分析接口
// export const analyzeWithDeepSeek = async (messages) => {
//   const apiKey = 'sk-211b96b42bb74392a17c9d506aac4480'
//   const baseURL = 'https://api.deepseek.com/v1'
  
//   try {
//     const response = await axios.post(
//       `${baseURL}/chat/completions`,
//       {
//         model: 'deepseek-chat',
//         messages: messages,
//         temperature: 0.7,
//         max_tokens: 2000
//       },
//       {
//         headers: {
//           'Content-Type': 'application/json',
//           'Authorization': `Bearer ${apiKey}`
//         }
//       }
//     )
//     return response.data
//   } catch (error) {
//     console.error('DeepSeek API调用失败:', error)
//     throw error
//   }
// }


// DeepSeek官方 - 流式请求（使用 Fetch API）
// export const analyzeWithDeepSeek = async (messages, onChunk) => {
//   const apiKey = 'sk-211b96b42bb74392a17c9d506aac4480'
//   const baseURL = 'https://api.deepseek.com/v1'
  
//   try {
//     const response = await fetch(`${baseURL}/chat/completions`, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//         'Authorization': `Bearer ${apiKey}`
//       },
//       body: JSON.stringify({
//         model: 'deepseek-chat',
//         messages: messages,
//         temperature: 0.7,
//         max_tokens: 2000,
//         stream: true
//       })
//     })
    
//     if (!response.ok) {
//       throw new Error(`HTTP error! status: ${response.status}`)
//     }
    
//     const reader = response.body.getReader()
//     const decoder = new TextDecoder()
    
//     while (true) {
//       const { done, value } = await reader.read()
//       if (done) break
      
//       const chunk = decoder.decode(value, { stream: true })
//       const lines = chunk.split('\n').filter(line => line.trim())
      
//       for (const line of lines) {
//         if (line.startsWith('data: ')) {
//           const dataStr = line.slice(6)
//           if (dataStr === '[DONE]') continue
          
//           try {
//             const data = JSON.parse(dataStr)
//             if (data.choices && data.choices.length > 0 && data.choices[0].delta) {
//               const content = data.choices[0].delta.content
//               if (content) {
//                 onChunk(content)
//               }
//             }
//           } catch (e) {
//             // 忽略解析错误
//           }
//         }
//       }
//     }
//   } catch (error) {
//     console.error('魔塔社区 API调用失败:', error)
//     throw error
//   }
// }


// 魔塔社区 - 流式请求（使用 Fetch API）
export const analyzeWithDeepSeek = async (messages, onChunk) => {
  const apiKey = 'ms-e9ff31bc-53c0-4ded-9643-dc6eedf50a4b'
  const baseURL = 'https://api-inference.modelscope.cn/v1'
  
  try {
    const response = await fetch(`${baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-ai/DeepSeek-V4-Pro',
        messages: messages,
        temperature: 0.7,
        max_tokens: 2000,
        stream: true
      })
    })
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      
      const chunk = decoder.decode(value, { stream: true })
      const lines = chunk.split('\n').filter(line => line.trim())
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const dataStr = line.slice(6)
          if (dataStr === '[DONE]') continue
          
          try {
            const data = JSON.parse(dataStr)
            if (data.choices && data.choices.length > 0 && data.choices[0].delta) {
              const content = data.choices[0].delta.content
              if (content) {
                onChunk(content)
              }
            }
          } catch (e) {
            // 忽略解析错误
          }
        }
      }
    }
  } catch (error) {
    console.error('魔塔社区 API调用失败:', error)
    throw error
  }
}

//Nodapi - 流式请求（使用 Fetch API）
// export const analyzeWithDeepSeek = async (messages, onChunk) => {
//   const apiKey = 'sk-dRPeFfE7yQqBT8pUPBio64hKPQOj5YfwcJwrAwntqjRLE5kY'
//   const baseURL = 'https://www.nodapi.com/v1'
  
//   try {
//     const response = await fetch(`${baseURL}/chat/completions`, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//         'Authorization': `Bearer ${apiKey}`
//       },
//       body: JSON.stringify({
//         model: 'gemini-3.1-flash-lite-preview',
//         messages: messages,
//         temperature: 0.7,
//         max_tokens: 2000,
//         stream: true
//       })
//     })
    
//     if (!response.ok) {
//       throw new Error(`HTTP error! status: ${response.status}`)
//     }
    
//     const reader = response.body.getReader()
//     const decoder = new TextDecoder()
    
//     while (true) {
//       const { done, value } = await reader.read()
//       if (done) break
      
//       const chunk = decoder.decode(value, { stream: true })
//       const lines = chunk.split('\n').filter(line => line.trim())
      
//       for (const line of lines) {
//         if (line.startsWith('data: ')) {
//           const dataStr = line.slice(6)
//           if (dataStr === '[DONE]') continue
          
//           try {
//             const data = JSON.parse(dataStr)
//             if (data.choices && data.choices.length > 0 && data.choices[0].delta) {
//               const content = data.choices[0].delta.content
//               if (content) {
//                 onChunk(content)
//               }
//             }
//           } catch (e) {
//             // 忽略解析错误
//           }
//         }
//       }
//     }
//   } catch (error) {
//     console.error('魔塔社区 API调用失败:', error)
//     throw error
//   }
// }
