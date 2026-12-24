function Button({ children }) {
  return (
    <button className="bg-black-500 text-white px-4 py-2 rounded">
      {children}
    </button>
  );
}

export default Button;
