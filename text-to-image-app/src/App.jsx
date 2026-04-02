import { useState, useEffect } from 'react';

function App() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [image, setImage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Cleanup generated blob URLs to avoid memory leaks
    return () => {
      if (image && image.startsWith('blob:')) {
        URL.revokeObjectURL(image);
      }
    };
  }, [image]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    
    setIsGenerating(true);
    setError(null);
    setImage(null);
    
    try {
      const response = await fetch(
        "https://router.huggingface.co/nscale/v1/images/generations",
        {
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_HF_TOKEN}`,
            "Content-Type": "application/json",
          },
          method: "POST",
          body: JSON.stringify({
            response_format: "b64_json",
            prompt: prompt,
            model: "stabilityai/stable-diffusion-xl-base-1.0",
          }),
        }
      );
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `Failed with status ${response.status}`);
      }
      
      const contentType = response.headers.get("content-type");
      
      // The API could return a direct image blob or a JSON object depending on parameters setup
      if (contentType && contentType.includes("application/json")) {
        const json = await response.json();
        // Typically the openAI format is returned if specified
        if (json.data && json.data.length > 0 && json.data[0].b64_json) {
          setImage(`data:image/png;base64,${json.data[0].b64_json}`);
        } else if (json.image) {
          // Alternatively, some models return {"image": "base64..."}
          setImage(`data:image/png;base64,${json.image}`);
        } else {
          throw new Error("Unrecognizable JSON response format");
        }
      } else {
        // Fallback: the API returned raw bytes (like standard HF inference endpoint)
        const result = await response.blob();
        setImage(URL.createObjectURL(result));
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Something went wrong while generating the image. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className="app-container">
      <div className="content-wrapper">
        <header className="header">
          <h1>Nexus <span className="highlight">Create</span></h1>
          <p>Describe your vision and bring it to life instantly.</p>
        </header>

        <div className="generator-card">
          <form onSubmit={handleGenerate} className="input-group">
            <input
              type="text"
              placeholder="A futuristic glowing neon cybernetic tiger..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="prompt-input"
              disabled={isGenerating}
            />
            <button 
              type="submit" 
              className={`generate-btn ${isGenerating ? 'loading' : ''}`}
              disabled={isGenerating || !prompt.trim()}
            >
              {isGenerating ? (
                <>
                  <svg className="spinner" viewBox="0 0 50 50">
                    <circle className="path" cx="25" cy="25" r="20" fill="none" strokeWidth="5"></circle>
                  </svg>
                  <span>Generating</span>
                </>
              ) : (
                <>
                  <span>Generate</span>
                  <svg className="sparkles" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z"/>
                  </svg>
                </>
              )}
            </button>
          </form>
          {error && (
            <div className="error-message">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <p>{error}</p>
            </div>
          )}
        </div>

        <div className={`image-display-section ${image || isGenerating ? 'active' : ''}`}>
          {isGenerating ? (
            <div className="loading-state">
              <div className="pulse-ring"></div>
              <p>Creating your masterpiece...</p>
            </div>
          ) : image ? (
            <div className="image-container">
              <img src={image} alt="Generated result" className="generated-image" />
              <div className="image-actions">
                <button className="action-btn" onClick={() => setImage(null)}>
                  Clear
                </button>
                <button className="action-btn primary" onClick={() => window.open(image, '_blank')}>
                  View Full
                </button>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <div className="placeholder-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
              </div>
              <p>Your creation will appear here</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default App;
