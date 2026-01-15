const mongoose = require('mongoose');

const con = mongoose.connect(
  "mongodb+srv://admin:admin@cluster0.snpd5dx.mongodb.net/demo?appName=Cluster0",
  {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  }
)
.then(() => console.log('✅ Connection successful...'))
.catch((err) => console.log('❌ Connection error:', err));

module.exports=con

