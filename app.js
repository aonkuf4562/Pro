const urlParams = new URLSearchParams(window.location.search);
const table = urlParams.get('table') || 2;

document.getElementById("tableTitle").innerText = "Table " + table;

const supabaseClient = supabase.createClient(
  "https://tbnxprkczbrugxedqvvh.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRibnhwcmtjemJydWd4ZWRxdnZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0NjQ4ODksImV4cCI6MjA4ODA0MDg4OX0.qKR8tUBgMWEdyLLX2sGiCcRW7C2X6cml3jkBI0OHNFQ"
);

const menuItems = [
  {name:"Fried Rice", price:50, type:"food", image:"greentea.png"},
  {name:"Coffee", price:40, type:"drink", image:"greentea.png"},
  {name:"Green Tea", price:35, type:"sweet", image:"images/greentea.png"}
];

let cart = [];

function renderMenu(){
  const div = document.getElementById("menu");
  div.innerHTML = "";

  menuItems.forEach((item,index)=>{
    div.innerHTML += `
      <div class="menu-card" onclick="openOption(${index})">
        <img src="${item.image}" alt="${item.name}">
        <div class="menu-info">
          <h3>${item.name}</h3>
          <p class="price">${item.price} ฿</p>
        </div>
      </div>
    `;
  });
}
function changeQtyMenu(index, delta){
  const item = menuItems[index];
  const found = cart.find(i=>i.name===item.name);

  if(found){
    found.quantity += delta;
    if(found.quantity <= 0){
      cart = cart.filter(i=>i.name !== item.name);
    }
  }else if(delta > 0){
    cart.push({name:item.name, price:item.price, quantity:1});
  }

  renderCart();

  const qty = cart.find(i=>i.name===item.name)?.quantity || 0;
  document.getElementById("qty-"+index).innerText = qty;
}

function addItem(name,price){
  const found = cart.find(i=>i.name===name);
  if(found){ found.quantity++; }
  else{ cart.push({name,price,quantity:1}); }
  renderCart();
}

function renderCart(){
  const div = document.getElementById("cart");
  let total = 0;

  if(cart.length === 0){
    div.innerHTML = "<p style='opacity:0.6'>ยังไม่มีรายการ</p>";
    document.getElementById("total").innerText = 0;
    return;
  }

  div.innerHTML = cart.map((item,index)=>{
    total += item.price * item.quantity;

    return `
      <div class="cart-item">
        <span class="cart-text">
          ${item.name} x${item.quantity}
        </span>
        <button class="delete-btn" data-index="${index}">
          ลบ
        </button>
      </div>
    `;
  }).join("");

  // ปุ่มลบทุกออเดอร์
  div.innerHTML += `
    <button class="clear-btn">ลบทั้งหมด</button>
  `;

  document.getElementById("total").innerText = total;

  // bind ปุ่มลบทีละรายการ
  document.querySelectorAll(".delete-btn").forEach(btn=>{
    btn.addEventListener("click", function(){
      const index = this.getAttribute("data-index");
      removeItem(index);
    });
  });

  // bind ปุ่มลบทั้งหมด
  document.querySelector(".clear-btn").addEventListener("click", clearCart);
}

function removeItem(index){
  cart.splice(Number(index),1);
  renderCart();
}

function clearCart(){
  if(confirm("ต้องการลบทั้งหมดหรือไม่?")){
    cart = [];
    renderCart();
  }
}

function changeQty(name,delta){
  const item=cart.find(i=>i.name===name);
  item.quantity+=delta;
  if(item.quantity<=0){
    cart=cart.filter(i=>i.name!==name);
  }
  renderCart();
}

async function submitOrder(){
  if(cart.length===0){ 
    alert("Cart empty"); 
    return; 
  }

  const { data, error } = await supabaseClient
    .from("orders")
    .insert([{ table_number: table }])
    .select();

  if(error){ 
    console.error(error);
    alert("Error creating order"); 
    return; 
  }

  const orderId=data[0].id;

  for(const item of cart){
    await supabaseClient.from("order_items").insert([
      { order_id: orderId, ...item }
    ]);
  }

  alert("Order Sent!");
  cart=[];
  renderCart();
}

renderMenu();

let selectedItem = null;
let selectedOption = "";

function openOption(index){
  selectedItem = menuItems[index];
  document.getElementById("modalTitle").innerText = selectedItem.name;

  let optionsHtml = "";

  if(selectedItem.type === "food"){
    optionsHtml = `
      <label><input type="radio" name="option" value="เผ็ดน้อย"> เผ็ดน้อย</label><br>
      <label><input type="radio" name="option" value="เผ็ดปกติ"> เผ็ดปกติ</label><br>
      <label><input type="radio" name="option" value="เผ็ดมาก"> เผ็ดมาก</label>
    `;
  }

  if(selectedItem.type === "drink"){
    optionsHtml = `
      <label><input type="radio" name="option" value="ใส่น้ำแข็ง"> ใส่น้ำแข็ง</label><br>
      <label><input type="radio" name="option" value="ไม่ใส่น้ำแข็ง"> ไม่ใส่น้ำแข็ง</label>
    `;
  }

  if(selectedItem.type === "sweet"){
    optionsHtml = `
      <label><input type="radio" name="option" value="หวานน้อย"> หวานน้อย</label><br>
      <label><input type="radio" name="option" value="หวานปกติ"> หวานปกติ</label><br>
      <label><input type="radio" name="option" value="หวานมาก"> หวานมาก</label>
    `;
  }

  document.getElementById("optionArea").innerHTML = optionsHtml;
  document.getElementById("optionModal").style.display="flex";
}

function closeModal(){
  document.getElementById("optionModal").style.display="none";
}

function confirmAdd(){
  const option = document.querySelector('input[name="option"]:checked');
  if(!option){
    alert("Please select option");
    return;
  }

  selectedOption = option.value;

  cart.push({
    name: selectedItem.name + " (" + selectedOption + ")",
    price: selectedItem.price,
    quantity:1
  });

  closeModal();
  renderCart();
}