const fetch = require('node-fetch');

async function testChatbot() {
    try {
        const response = await fetch('http://localhost:3000/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                messages: [
                    { role: 'user', content: 'What services do you offer?' }
                ],
                model: 'llama-3.3-70b-versatile',
                temperature: 0.7,
                stream: false
            })
        });

        if (!response.ok) {
            const error = await response.json();
            console.error('Error:', error);
            return;
        }

        const data = await response.json();
        console.log('Response:', data);
    } catch (error) {
        console.error('Test failed:', error);
    }
}

testChatbot();
