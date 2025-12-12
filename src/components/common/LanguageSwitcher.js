import React from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaGlobe } from 'react-icons/fa';
import { setLanguage, getLanguage, t } from '../../utils/i18n';

const LanguageSwitcher = () => {
  const currentLang = getLanguage();
  
  const handleLanguageChange = (lang) => {
    setLanguage(lang);
    window.location.reload(); // Refresh to apply language changes
  };

  return (
    <Dropdown align="end">
      <Dropdown.Toggle variant="outline-light" size="sm">
        <FaGlobe /> {currentLang === 'en' ? 'English' : 'नेपाली'}
      </Dropdown.Toggle>
      
      <Dropdown.Menu>
        <Dropdown.Item onClick={() => handleLanguageChange('en')}>
          English
        </Dropdown.Item>
        <Dropdown.Item onClick={() => handleLanguageChange('ne')}>
          नेपाली
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default LanguageSwitcher;