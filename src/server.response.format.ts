
export const serverResponse = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Server Status</title>

    <style>
        body {
            margin: 0;
            font-family: Arial, sans-serif;
            background: #111827;
            color: white;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
        }

        .card {
            text-align: center;
            background: #1f2937;
            padding: 40px;
            border-radius: 16px;
            box-shadow: 0 10px 30px #0005;
        }

        h1 { color: #4ade80; }
        p { color: #d1d5db; }
        span { color: #93c5fd; 
             }
        .keep-going{display: block; margin-top: 5px; font-size: 1.2rem; font-weight: bold;}
        .name{color: #fdc017}
    </style>
</head>

<body>
    <div class="card">
        <h1>🚀 Server is Running!</h1>
        <p>Your API is up and running successfully.</p>
        <span> Port 3000 🐈</span><br>
        <span class="keep-going"> Keep Going <span class="name">Eng Ibrahim Ragab</span> </span>
    </div>
</body>
</html>
`
