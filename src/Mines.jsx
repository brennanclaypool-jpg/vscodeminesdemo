import { useState, useCallback, useEffect } from 'react'
import './Mines.css'

const GRID_SIZES = [4, 6, 8]

function Mines() {
  const [gridSize, setGridSize] = useState(8)
  const [mineInput, setMineInput] = useState('5')
  const [mineCount, setMineCount] = useState(5)
  const [mineError, setMineError] = useState('')
  const [mines, setMines] = useState(new Set())
  const [revealed, setRevealed] = useState(new Set())
  const [gameOver, setGameOver] = useState(false)
  const [won, setWon] = useState(false)
  const [gameStarted, setGameStarted] = useState(false)
  const [highScores, setHighScores] = useState({})

  const totalSquares = gridSize * gridSize
  const maxMines = totalSquares - 1

  // Load high scores from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('minesHighScores')
    if (saved) {
      setHighScores(JSON.parse(saved))
    }
  }, [])

  // Save high score when game ends (win or lose)
  useEffect(() => {
    if (won || gameOver) {
      const key = `${gridSize}x${gridSize}-${mineCount}`
      // Count only safe squares revealed (exclude mines)
      const safeRevealed = [...revealed].filter(idx => !mines.has(idx)).length
      const existingScore = highScores[key] || 0

      if (safeRevealed > existingScore) {
        const newHighScores = { ...highScores, [key]: safeRevealed }
        setHighScores(newHighScores)
        localStorage.setItem('minesHighScores', JSON.stringify(newHighScores))
      }
    }
  }, [won, gameOver, gridSize, mineCount, revealed, mines, highScores])

  const getCurrentHighScore = () => {
    const key = `${gridSize}x${gridSize}-${mineCount}`
    return highScores[key] || 0
  }

  const validateMineCount = (value) => {
    const num = parseInt(value)
    if (isNaN(num)) {
      return 'Please enter a valid number'
    }
    if (num < 1) {
      return 'Minimum 1 mine required'
    }
    if (num > maxMines) {
      return `Maximum ${maxMines} mines for ${gridSize}x${gridSize} grid`
    }
    return ''
  }

  const handleMineSubmit = () => {
    const error = validateMineCount(mineInput)
    if (error) {
      setMineError(error)
      return
    }
    setMineError('')
    setMineCount(parseInt(mineInput))
  }

  const handleMineInputChange = (e) => {
    setMineInput(e.target.value)
    setMineError('')
  }

  const handleMineInputKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleMineSubmit()
    }
  }

  const handleGridSizeChange = (size) => {
    setGridSize(size)
    setGameStarted(false)
    setRevealed(new Set())
    setMines(new Set())
    setGameOver(false)
    setWon(false)
    setMineError('')
    // Adjust mine count if it exceeds new max
    const newMax = size * size - 1
    if (mineCount > newMax) {
      setMineCount(Math.min(5, newMax))
      setMineInput(String(Math.min(5, newMax)))
    }
  }

  const initializeGame = useCallback((selectedMineCount, selectedGridSize) => {
    const total = selectedGridSize * selectedGridSize
    const newMines = new Set()
    while (newMines.size < selectedMineCount) {
      newMines.add(Math.floor(Math.random() * total))
    }
    setMines(newMines)
    setRevealed(new Set())
    setGameOver(false)
    setWon(false)
    setGameStarted(true)
  }, [])

  const handleSquareClick = (index) => {
    if (gameOver || won || revealed.has(index)) return

    if (!gameStarted) {
      initializeGame(mineCount, gridSize)
      return
    }

    const newRevealed = new Set(revealed)
    newRevealed.add(index)
    setRevealed(newRevealed)

    if (mines.has(index)) {
      setGameOver(true)
    } else if (newRevealed.size === totalSquares - mines.size) {
      setWon(true)
    }
  }

  const handleNewGame = () => {
    const error = validateMineCount(mineInput)
    if (error) {
      setMineError(error)
      return
    }
    setMineError('')
    setMineCount(parseInt(mineInput))
    initializeGame(parseInt(mineInput), gridSize)
  }

  const getSquareClass = (index) => {
    const classes = ['square']

    if (revealed.has(index)) {
      classes.push('revealed')
      if (mines.has(index)) {
        classes.push('mine')
      } else {
        classes.push('safe')
      }
    }

    if (gameOver && mines.has(index) && !revealed.has(index)) {
      classes.push('revealed', 'mine', 'unrevealed-mine')
    }

    return classes.join(' ')
  }

  const getSquareContent = (index) => {
    if (revealed.has(index) && mines.has(index)) {
      return <span className="mine-icon">💣</span>
    }
    if (gameOver && mines.has(index)) {
      return <span className="mine-icon">💣</span>
    }
    if (revealed.has(index) && !mines.has(index)) {
      return <span className="gem-icon">💎</span>
    }
    return null
  }

  const isInputDisabled = gameStarted && !gameOver && !won

  return (
    <div className="mines-container">
      <h1 className="title">MINES</h1>

      <div className="high-score">
        Best: {getCurrentHighScore()} / {totalSquares - mineCount} squares
      </div>

      <div className={`status ${gameOver ? 'lost' : won ? 'won' : ''}`}>
        {!gameStarted && 'Click any square to start'}
        {gameStarted && !gameOver && !won && `${totalSquares - mines.size - revealed.size} squares remaining`}
        {gameOver && 'BOOM! Game Over'}
        {won && 'You Win!'}
      </div>

      <div className="grid-size-selector">
        {GRID_SIZES.map((size) => (
          <button
            key={size}
            className={`grid-size-btn ${gridSize === size ? 'active' : ''}`}
            onClick={() => handleGridSizeChange(size)}
            disabled={isInputDisabled}
          >
            {size}x{size}
          </button>
        ))}
      </div>

      <div
        className="grid"
        style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}
      >
        {Array.from({ length: totalSquares }, (_, index) => (
          <button
            key={index}
            className={getSquareClass(index)}
            onClick={() => handleSquareClick(index)}
            disabled={gameOver || won}
          >
            {getSquareContent(index)}
          </button>
        ))}
      </div>

      <div className="controls">
        <div className="mine-input-group">
          <label htmlFor="mineCount">Mines:</label>
          <div className="mine-input-row">
            <input
              type="text"
              id="mineCount"
              value={mineInput}
              onChange={handleMineInputChange}
              onKeyDown={handleMineInputKeyDown}
              disabled={isInputDisabled}
              className={mineError ? 'error' : ''}
              placeholder="1-15"
            />
            <button
              className="set-mines-btn"
              onClick={handleMineSubmit}
              disabled={isInputDisabled}
            >
              Set
            </button>
          </div>
          {mineError && <div className="mine-error">{mineError}</div>}
        </div>

        <button className="new-game-btn" onClick={handleNewGame}>
          New Game
        </button>
      </div>
    </div>
  )
}

export default Mines
