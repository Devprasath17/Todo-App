const http = require('http');

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/todos',
  method: 'GET'
};

const req = http.request(options, (res) => {
  let data = '';
  
  console.log('Status Code:', res.statusCode);
  console.log('Headers:', res.headers);
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Body:', data);
  });
});

req.on('error', (error) => {
  console.error('Error:', error.message);
});

req.end();
