//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { createRoot } from 'react-dom/client';
import { overrideFormattingLocale, setStrings } from '@microsoft/fabric-visuals-core';
import { strings } from '@microsoft/fabric-visuals-core/localization/locales/es';

import { Root } from './Root';
import { bootstrapAuth } from './services/rayfin-auth.service';

import './global.css';

setStrings('es', strings);
overrideFormattingLocale('es-ES');

const rayfinAuthService = await bootstrapAuth();

createRoot(document.getElementById('root')!).render(
  <Root rayfinAuthService={rayfinAuthService} />
);
