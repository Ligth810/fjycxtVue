// DeepSeek 后端接口 - 流式对话
export const chatStream = async (prompt, onChunk) => {
  try {
    const formData = new URLSearchParams()
    formData.append('prompt', prompt)

    const response = await fetch('/api/deepseek/chatStream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
      },
      body: formData
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue
        if (!trimmed.startsWith('data:')) continue

        const dataStr = trimmed.slice(5).trim()
        if (!dataStr || dataStr === '[DONE]') continue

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
  } catch (error) {
    console.error('AI对话请求失败:', error)
    throw error
  }
}
