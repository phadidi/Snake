import { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'

const GRID_SIZE = 20
const CELL_SIZE = 20

function App() {
  const [snake, setSnake] = useState([[10, 10]])
  const [food, setFood] = useState([15, 15])
  const [direction, setDirection] = useState([1, 0])
  const [nextDirection, setNextDirection] = useState([1, 0])
  const [gameOver, setGameOver] = useState(false)
  const [score, setScore] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const gameLoopRef = useRef()
  const touchStartRef = useRef({ x: 0, y: 0 })

  // Generate random food position that doesn't overlap with snake
  const generateFood = useCallback(() => {
    let newFood
    do {
      newFood = [Math.floor(Math.random() * GRID_SIZE), Math.floor(Math.random() * GRID_SIZE)]
    } while (snake.some(segment => segment[0] === newFood[0] && segment[1] === newFood[1]))
    return newFood
  }, [snake])

  // Reset game to initial state
  const handleReset = useCallback(() => {
    setSnake([[10, 10]])
    setFood(generateFood())
    setDirection([1, 0])
    setNextDirection([1, 0])
    setGameOver(false)
    setScore(0)
    setIsRunning(false)
  }, [generateFood])

  // Change snake direction (prevents 180-degree turns)
  const changeDirection = useCallback((newDir) => {
    if (newDir[0] !== 0 && direction[0] === 0) setNextDirection(newDir)
    if (newDir[1] !== 0 && direction[1] === 0) setNextDirection(newDir)
  }, [direction])

  // Toggle play/pause or restart after game over
  const handlePlayPause = useCallback(() => {
    if (gameOver) {
      handleReset()
      setIsRunning(true)
    } else {
      setIsRunning(!isRunning)
    }
  }, [gameOver, isRunning, handleReset])

  // Handle keyboard and touch input
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault()
      }

      switch (e.key) {
        case 'ArrowUp':
          changeDirection([0, -1])
          break
        case 'ArrowDown':
          changeDirection([0, 1])
          break
        case 'ArrowLeft':
          changeDirection([-1, 0])
          break
        case 'ArrowRight':
          changeDirection([1, 0])
          break
        case ' ':
          handlePlayPause()
          break
      }
    }

    // Track touch start position for swipe detection
    const handleTouchStart = (e) => {
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY
      }
    }

    // Detect swipe direction based on touch movement
    const handleTouchEnd = (e) => {
      const deltaX = e.changedTouches[0].clientX - touchStartRef.current.x
      const deltaY = e.changedTouches[0].clientY - touchStartRef.current.y
      
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX > 30) changeDirection([1, 0])
        else if (deltaX < -30) changeDirection([-1, 0])
      } else {
        if (deltaY > 30) changeDirection([0, 1])
        else if (deltaY < -30) changeDirection([0, -1])
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    window.addEventListener('touchstart', handleTouchStart)
    window.addEventListener('touchend', handleTouchEnd)
    
    return () => {
      window.removeEventListener('keydown', handleKeyPress)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchend', handleTouchEnd)
    }
  }, [changeDirection, handlePlayPause])

  // Main game loop - moves snake every 100ms
  useEffect(() => {
    if (!isRunning || gameOver) return

    gameLoopRef.current = setInterval(() => {
      setSnake(prevSnake => {
        setDirection(nextDirection)
        const head = prevSnake[0]
        const newHead = [head[0] + nextDirection[0], head[1] + nextDirection[1]]

        // Check collision with walls or self
        if (
          newHead[0] < 0 || newHead[0] >= GRID_SIZE ||
          newHead[1] < 0 || newHead[1] >= GRID_SIZE ||
          prevSnake.some(segment => segment[0] === newHead[0] && segment[1] === newHead[1])
        ) {
          setGameOver(true)
          setIsRunning(false)
          return prevSnake
        }

        const newSnake = [newHead, ...prevSnake]

        // Check if snake ate food
        if (newHead[0] === food[0] && newHead[1] === food[1]) {
          setScore(s => s + 1)
          setFood(generateFood())
        } else {
          newSnake.pop()
        }

        return newSnake
      })
    }, 100)

    return () => clearInterval(gameLoopRef.current)
  }, [isRunning, gameOver, nextDirection, food, generateFood])

  return (
    <div className={`game-container ${darkMode ? 'dark-mode' : ''}`}>
      <button className="dark-mode-toggle" onClick={() => setDarkMode(!darkMode)}>
        {darkMode ? '☀️' : '🌙'}
      </button>
      <div className="header-section">
        <h1>Snake Game</h1>
        <div className="score">Score: {score}</div>
      </div>
      <div className="game-board">
        {Array.from({ length: GRID_SIZE }).map((_, y) =>
          Array.from({ length: GRID_SIZE }).map((_, x) => {
            const isSnake = snake.some(segment => segment[0] === x && segment[1] === y)
            const isFood = food[0] === x && food[1] === y
            const isHead = snake[0][0] === x && snake[0][1] === y

            return (
              <div
                key={`${x}-${y}`}
                className={`cell ${isSnake ? 'snake' : ''} ${isFood ? 'food' : ''} ${isHead ? 'head' : ''}`}
              />
            )
          })
        )}
      </div>
      <div className="controls-section">
        {/* D-pad style directional controls */}
        <div className="arrow-buttons">
          <button className="arrow-btn up" onClick={() => changeDirection([0, -1])}>▲</button>
          <button className="arrow-btn left" onClick={() => changeDirection([-1, 0])}>◀</button>
          <button className="arrow-btn down" onClick={() => changeDirection([0, 1])}>▼</button>
          <button className="arrow-btn right" onClick={() => changeDirection([1, 0])}>▶</button>
        </div>
        <div className="controls">
          <p>Move with the Arrow keys or buttons.<br/>Use Space to pause or resume the game.</p>
          {!gameOver && (
            <>
              <button onClick={handlePlayPause} className="play-pause-btn">
                {isRunning ? 'Pause' : 'Play'}
              </button>
              <button onClick={handleReset} className="reset-btn">New Game</button>
            </>
          )}
        </div>
      </div>
      {gameOver && (
        <div className="game-over">
          <div className={`game-over-content ${darkMode ? 'dark-mode' : ''}`}>
            <h2>Game Over!</h2>
            <p>Final Score: {score}</p>
            <p className="replay-hint">Press Space or click below to play again</p>
            <button onClick={handlePlayPause}>Play Again</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
